import { useCallback, useEffect, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import {
    MAX_LATEST_TRADES,
    mergeLatestTrades,
    toLatestTradeRow,
} from '@/features/trade/chart-market/mergeLatestTrades'

function isSuccessCode(code) {
    return code === 0 || code === 200
}

function looksLikeTradeItem(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false
    return (
        value.id != null ||
        value.i != null ||
        value.p != null ||
        value.price != null ||
        value.q != null ||
        value.quantity != null
    )
}

function unwrapTradeList(payload) {
    if (!payload) return null
    if (Array.isArray(payload)) return payload
    if (typeof payload !== 'object') return null
    if (Array.isArray(payload.trades)) return payload.trades
    if (Array.isArray(payload.list)) return payload.list
    if (Array.isArray(payload.data)) return payload.data
    if (looksLikeTradeItem(payload)) return [payload]
    return null
}

/**
 * 解析 WS 成交。现货 ticker / 订单簿实际走 action+result，
 * 协议文档则是 event/channel/data。两种都收。
 * event=snapshot 也按 id 合并（不整表替换），避免后端只用 snapshot 推时列表不更新。
 */
function extractTradePayload(message) {
    if (!message || typeof message !== 'object') return null
    return (
        unwrapTradeList(message.data) ??
        unwrapTradeList(message.result) ??
        (looksLikeTradeItem(message) ? [message] : null)
    )
}

function extractSnapshotRows(res) {
    const payload = res?.data ?? res?.extra?.raw?.data
    return unwrapTradeList(payload) ?? []
}

/**
 * 最新成交通用 feed：REST 快照 + WS event=data 增量。
 * 快照未就绪时缓冲增量；同 id 取较新 t；最多 50 条。
 */
export function useLatestTradesFeed({ symbol, fetchSnapshot, subscribe, subscribeStatus } = {}) {
    const isFocused = useIsFocused()
    const [trades, setTrades] = useState([])

    const listRef = useRef([])
    const bufferRef = useRef([])
    const snapshotReadyRef = useRef(false)
    const requestIdRef = useRef(0)
    const seenDisconnectRef = useRef(false)

    const publish = useCallback(() => {
        setTrades(listRef.current.map(toLatestTradeRow))
    }, [])

    const loadSnapshot = useCallback(async () => {
        if (!symbol || typeof fetchSnapshot !== 'function') return
        const requestId = ++requestIdRef.current

        try {
            const res = await fetchSnapshot(symbol, { limit: MAX_LATEST_TRADES })
            if (requestId !== requestIdRef.current) return

            const hasSnapshot = isSuccessCode(res?.extra?.code)
            if (hasSnapshot) {
                listRef.current = mergeLatestTrades(
                    listRef.current,
                    extractSnapshotRows(res),
                )
            }
            const buffered = bufferRef.current
            bufferRef.current = []
            if (buffered.length > 0) {
                listRef.current = mergeLatestTrades(listRef.current, buffered)
            }
            snapshotReadyRef.current = true
            publish()
        } catch (error) {
            if (requestId !== requestIdRef.current) return
            snapshotReadyRef.current = true
            if (bufferRef.current.length > 0) {
                listRef.current = mergeLatestTrades(listRef.current, bufferRef.current)
                bufferRef.current = []
                publish()
            }
            console.warn('[useLatestTradesFeed] fetch snapshot failed:', error)
        }
    }, [symbol, fetchSnapshot, publish])

    useEffect(() => {
        if (!symbol || !isFocused || typeof subscribe !== 'function') {
            requestIdRef.current += 1
            listRef.current = []
            bufferRef.current = []
            snapshotReadyRef.current = false
            seenDisconnectRef.current = false
            setTrades([])
            return undefined
        }

        listRef.current = []
        bufferRef.current = []
        snapshotReadyRef.current = false
        seenDisconnectRef.current = false
        setTrades([])

        const unsubscribe = subscribe(symbol, (message) => {
            const items = extractTradePayload(message)
            if (!items) return

            if (!snapshotReadyRef.current) {
                bufferRef.current.push(...items)
                return
            }

            listRef.current = mergeLatestTrades(listRef.current, items)
            publish()
        })

        const unsubscribeStatus =
            typeof subscribeStatus === 'function'
                ? subscribeStatus((connected) => {
                      if (!connected) {
                          seenDisconnectRef.current = true
                          return
                      }
                      if (!seenDisconnectRef.current) return
                      seenDisconnectRef.current = false
                      snapshotReadyRef.current = false
                      loadSnapshot()
                  })
                : () => {}

        loadSnapshot()

        return () => {
            requestIdRef.current += 1
            if (typeof unsubscribe === 'function') unsubscribe()
            if (typeof unsubscribeStatus === 'function') unsubscribeStatus()
        }
    }, [symbol, isFocused, subscribe, subscribeStatus, loadSnapshot, publish])

    return trades
}
