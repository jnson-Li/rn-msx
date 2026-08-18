import { useCallback, useEffect, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { getStockMarketOrderbook, getStockMarketPriceSteps } from '@/api/us-trade'
import spotSocketGateway from '@/views/spot-details/services/spotSocketGateway'

const SNAPSHOT_DEPTH = 100
const WS_INTERVAL_MS = '500ms'

function normalizeSpotSymbol(symbol) {
    return String(symbol || '')
        .replace(/\.M$/i, '')
        .toUpperCase()
}

function buildOrderBookStream(symbol, step) {
    const base = `${symbol}@order_book${SNAPSHOT_DEPTH}@${WS_INTERVAL_MS}`
    if (step == null || step === '') return base
    return `${base}@${step}`
}

function toSortedLevels(levels) {
    if (!Array.isArray(levels)) return []
    return levels
        .map((level) => {
            const price = level?.[0]
            const amount = level?.[1]
            if (price == null || amount == null) return null
            const amountNum = Number(amount)
            if (!Number.isFinite(amountNum) || amountNum <= 0) return null
            return [String(price), String(amount)]
        })
        .filter(Boolean)
        .sort((a, b) => Number(b[0]) - Number(a[0]))
}

function resolveTimestamp(payload) {
    const raw = payload?.timestamp ?? payload?.time ?? payload?.T
    const n = Number(raw)
    if (!Number.isFinite(n)) return null
    // HTTP 快照常为毫秒，WS 可能为秒；统一到毫秒再比较，避免把后续推送当过期丢掉
    return n < 1e12 ? n * 1000 : n
}

const EMPTY_BOOK = { asks: [], bids: [] }

/**
 * RWA 现货订单簿 v1（假盘）：HTTP 快照 + WS 全量替换，按 timestamp 取较新一侧。
 * 换步进时保留上一档盘口直到新快照/WS 到达，避免清空导致闪烁。
 */
export function useRwaSpotOrderBookV1(symbol) {
    const isFocused = useIsFocused()

    const [steps, setSteps] = useState([])
    const [selectedStep, setSelectedStep] = useState(null)
    const [book, setBook] = useState(EMPTY_BOOK)
    const [latestPrice, setLatestPrice] = useState(null)

    const timestampRef = useRef(0)
    const requestIdRef = useRef(0)
    const selectedStepRef = useRef(selectedStep)
    const prevSymbolRef = useRef(symbol)
    selectedStepRef.current = selectedStep

    const streamSymbol = normalizeSpotSymbol(symbol)

    useEffect(() => {
        if (!symbol) {
            setSteps([])
            setSelectedStep(null)
            return undefined
        }

        let cancelled = false
        getStockMarketPriceSteps(symbol)
            .then((res) => {
                if (cancelled) return
                const nextSteps = Array.isArray(res?.data?.steps) ? res.data.steps : []
                if (res?.extra?.code !== 0 || nextSteps.length === 0) return
                setSteps(nextSteps)
                setSelectedStep((prev) => (prev && nextSteps.includes(prev) ? prev : nextSteps[0]))
            })
            .catch((error) => {
                console.warn('[useRwaSpotOrderBookV1] fetch steps failed:', error)
            })

        return () => {
            cancelled = true
        }
    }, [symbol])

    // 切 symbol / 清空时才清空盘口；换步进不清空，避免闪白
    useEffect(() => {
        const prevSymbol = prevSymbolRef.current
        prevSymbolRef.current = symbol

        if (!symbol) {
            timestampRef.current = 0
            setBook(EMPTY_BOOK)
            setLatestPrice(null)
            return
        }

        if (prevSymbol && prevSymbol !== symbol) {
            timestampRef.current = 0
            setBook(EMPTY_BOOK)
            setLatestPrice(null)
        }
    }, [symbol])

    const applyBookIfNewer = useCallback((payload, expectedStep) => {
        if (!payload) return false
        // 仅接受当前步进的数据，防止换步进竞态写回旧档
        if (
            expectedStep != null &&
            expectedStep !== '' &&
            String(selectedStepRef.current) !== String(expectedStep)
        ) {
            return false
        }

        const ts = resolveTimestamp(payload)
        if (ts != null && ts < timestampRef.current) return false
        if (ts != null) timestampRef.current = ts

        setBook({
            asks: toSortedLevels(payload.asks),
            bids: toSortedLevels(payload.bids),
        })
        return true
    }, [])

    const loadSnapshot = useCallback(
        async (step) => {
            if (!symbol || step == null || step === '') return
            const requestId = ++requestIdRef.current

            try {
                const res = await getStockMarketOrderbook(symbol, {
                    depth: SNAPSHOT_DEPTH,
                    step,
                })
                if (requestId !== requestIdRef.current) return
                if (res?.extra?.code === 0 && res?.data) {
                    applyBookIfNewer(res.data, step)
                }
            } catch (error) {
                if (requestId === requestIdRef.current) {
                    console.warn('[useRwaSpotOrderBookV1] fetch snapshot failed:', error)
                }
            }
        },
        [symbol, applyBookIfNewer],
    )

    // ticker 与步进无关：独立订阅，换步进不重订，避免中间价闪烁
    useEffect(() => {
        if (!streamSymbol || !isFocused) return undefined

        const tickerStream = `${streamSymbol}@ticker`
        const unsubscribeTicker = spotSocketGateway.subscribeStream(tickerStream, (message) => {
            const close = message?.result?.c ?? message?.data?.c
            if (close != null && close !== '') {
                setLatestPrice(String(close))
            }
        })

        return () => {
            unsubscribeTicker()
        }
    }, [streamSymbol, isFocused])

    // 盘口：换步进时重订 WS + 拉快照，但保留上一档数据直到新数据到达
    useEffect(() => {
        if (!streamSymbol || !isFocused || selectedStep == null || selectedStep === '') {
            return undefined
        }

        const stepForThisSub = selectedStep
        // 新步进的数据应覆盖旧盘口：重置时间戳，但不清空 UI
        timestampRef.current = 0

        const obStream = buildOrderBookStream(streamSymbol, stepForThisSub)

        const unsubscribeOrderBook = spotSocketGateway.subscribeStream(obStream, (message) => {
            const payload = message?.data || message?.result
            if (!payload) return
            if (
                payload.step != null &&
                payload.step !== '' &&
                String(payload.step) !== String(selectedStepRef.current)
            ) {
                return
            }
            applyBookIfNewer(
                {
                    ...payload,
                    timestamp: payload.timestamp ?? message?.time,
                },
                stepForThisSub,
            )
        })

        loadSnapshot(stepForThisSub)

        return () => {
            requestIdRef.current += 1
            unsubscribeOrderBook()
        }
    }, [streamSymbol, isFocused, selectedStep, loadSnapshot, applyBookIfNewer])

    return {
        steps,
        selectedStep,
        setSelectedStep,
        asks: book.asks,
        bids: book.bids,
        latestPrice,
        serverAggregated: true,
    }
}
