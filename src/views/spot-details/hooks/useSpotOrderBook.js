import { useCallback, useEffect, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { getStockMarketOrderbook, getStockMarketPriceSteps } from '@/api/us-trade'

import spotSocketGateway from '../services/spotSocketGateway'
import {
    applyDiff,
    applySnapshot,
    createEmptyBook,
    toSortedArrays,
} from '../utils/spotOrderBookMerge'

const SNAPSHOT_DEPTH = 100
// 增量重连/缺口后重新拉快照的最小间隔，防止抖动时频繁请求
const RESYNC_COOLDOWN = 800

/**
 * MSX 现货实时订单簿 + 最新价。
 * - 步进：REST /api/v1/stock/market/price-steps/{symbol}
 * - 快照：REST /api/v1/stock/market/orderbook/{symbol}?depth&with_id&step
 * - 增量/最新价：spot WS（{symbol}@order_book_update / {symbol}@ticker）
 * 合并基于全精度原始价位，调用方负责按步长聚合展示。
 */
export function useSpotOrderBook(symbol) {
    const isFocused = useIsFocused()

    const [steps, setSteps] = useState([])
    const [selectedStep, setSelectedStep] = useState(null)
    const [book, setBook] = useState({ asks: [], bids: [] })
    const [latestPrice, setLatestPrice] = useState(null)

    const bookRef = useRef(createEmptyBook())
    const bufferRef = useRef([])
    const snapshotReadyRef = useRef(false)
    const resyncingRef = useRef(false)
    const lastResyncAtRef = useRef(0)
    const requestIdRef = useRef(0)
    const selectedStepRef = useRef(selectedStep)
    selectedStepRef.current = selectedStep

    const streamSymbol = String(symbol || '')
        .replace(/\.M$/i, '')
        .toUpperCase()

    // 价格步进
    useEffect(() => {
        if (!symbol) {
            setSteps([])
            setSelectedStep(null)
            return undefined
        }

        // 换币种先清空，避免用旧 step 请求新 symbol 快照
        setSelectedStep(null)
        setSteps([])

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
                console.warn('[useSpotOrderBook] fetch steps failed:', error)
            })

        return () => {
            cancelled = true
        }
    }, [symbol])

    const publish = useCallback(() => {
        setBook(toSortedArrays(bookRef.current))
    }, [])

    const loadSnapshot = useCallback(async () => {
        if (!symbol) return
        const step = selectedStepRef.current
        if (step == null || step === '') return

        // 允许覆盖进行中的请求（切步进 / 缺口 resync）
        resyncingRef.current = true
        snapshotReadyRef.current = false
        lastResyncAtRef.current = Date.now()
        const requestId = ++requestIdRef.current
        const stepForRequest = step

        try {
            const res = await getStockMarketOrderbook(symbol, {
                depth: SNAPSHOT_DEPTH,
                with_id: true,
                step: stepForRequest,
            })
            if (requestId !== requestIdRef.current) return
            if (res?.extra?.code === 0 && res?.data) {
                applySnapshot(bookRef.current, res.data)

                // 回放缓冲的增量（在快照加载期间到达的消息）
                let needResync = false
                while (bufferRef.current.length > 0) {
                    const diff = bufferRef.current.shift()
                    const result = applyDiff(bookRef.current, diff)
                    if (result === 'resync') {
                        needResync = true
                        break
                    }
                }

                snapshotReadyRef.current = true
                resyncingRef.current = false
                publish()

                if (needResync) {
                    bufferRef.current = []
                    snapshotReadyRef.current = false
                    setTimeout(() => loadSnapshot(), RESYNC_COOLDOWN)
                }
            } else {
                resyncingRef.current = false
            }
        } catch (error) {
            if (requestId === requestIdRef.current) {
                resyncingRef.current = false
                console.warn('[useSpotOrderBook] fetch snapshot failed:', error)
            }
        }
    }, [symbol, publish])

    // 订阅增量 + ticker；快照等 selectedStep 就绪后再拉（见下方 effect）
    useEffect(() => {
        if (!streamSymbol || !isFocused) return undefined

        bookRef.current = createEmptyBook()
        bufferRef.current = []
        snapshotReadyRef.current = false
        resyncingRef.current = false
        setBook({ asks: [], bids: [] })

        const obStream = `${streamSymbol}@order_book_update`
        const tickerStream = `${streamSymbol}@ticker`

        const unsubscribeOrderBook = spotSocketGateway.subscribeStream(obStream, (message) => {
            const raw = message?.result || message?.data
            if (!raw || typeof raw !== 'object') return
            const diff = {
                ...raw,
                a: raw.a || raw.asks,
                b: raw.b || raw.bids,
            }
            if (!Array.isArray(diff.a) && !Array.isArray(diff.b)) return

            // 快照未就绪先缓冲
            if (!snapshotReadyRef.current) {
                bufferRef.current.push(diff)
                return
            }

            const result = applyDiff(bookRef.current, diff)
            if (result === 'applied') {
                publish()
            } else if (result === 'resync') {
                if (Date.now() - lastResyncAtRef.current >= RESYNC_COOLDOWN) {
                    loadSnapshot()
                }
            }
        })

        const unsubscribeTicker = spotSocketGateway.subscribeStream(tickerStream, (message) => {
            const close = message?.result?.c ?? message?.data?.c
            if (close != null && close !== '') {
                setLatestPrice(String(close))
            }
        })

        return () => {
            requestIdRef.current += 1
            unsubscribeOrderBook()
            unsubscribeTicker()
        }
    }, [streamSymbol, isFocused, loadSnapshot, publish])

    // 步进就绪或切换后拉快照
    useEffect(() => {
        if (!streamSymbol || !isFocused) return
        if (selectedStep == null || selectedStep === '') return
        loadSnapshot()
    }, [streamSymbol, isFocused, selectedStep, loadSnapshot])

    return {
        steps,
        selectedStep,
        setSelectedStep,
        asks: book.asks,
        bids: book.bids,
        latestPrice,
    }
}
