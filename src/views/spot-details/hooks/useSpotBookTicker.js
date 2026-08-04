import { useEffect, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { getStockMarketOrderbook } from '@/api/us-trade'

import spotSocketGateway from '../services/spotSocketGateway'

/**
 * MSX 现货最优买卖一。
 * - 快照：REST /api/v1/stock/market/orderbook/{symbol}（取卖一/买一）
 * - 实时：spot WS {symbol}@book_ticker
 * 返回 bid / ask。
 */

const SNAPSHOT_DEPTH = 1

function pickBestFromOrderbook(data, symbol) {
    if (!data || typeof data !== 'object') return null

    const asks = data.asks || data.a || []
    const bids = data.bids || data.b || []

    // 卖一：最低卖价
    let ask = null
    let askQty = null
    for (const level of asks) {
        if (!Array.isArray(level) || level.length < 2) continue
        const price = level[0]
        const qty = level[1]
        if (!(Number(qty) > 0)) continue
        if (ask == null || Number(price) < Number(ask)) {
            ask = String(price)
            askQty = String(qty)
        }
    }

    // 买一：最高买价
    let bid = null
    let bidQty = null
    for (const level of bids) {
        if (!Array.isArray(level) || level.length < 2) continue
        const price = level[0]
        const qty = level[1]
        if (!(Number(qty) > 0)) continue
        if (bid == null || Number(price) > Number(bid)) {
            bid = String(price)
            bidQty = String(qty)
        }
    }

    if (ask == null && bid == null) return null

    return {
        symbol: data.s ?? data.symbol ?? symbol ?? null,
        bid,
        bidQty,
        ask,
        askQty,
        updateId: data.id ?? data.lastUpdateId ?? data.u ?? null,
        timestamp: data.t ?? null,
    }
}

export function useSpotBookTicker(symbol) {
    const isFocused = useIsFocused()
    const [bookTicker, setBookTicker] = useState(null)
    const hasWsUpdateRef = useRef(false)
    const requestIdRef = useRef(0)

    useEffect(() => {
        if (!symbol || !isFocused) {
            setBookTicker(null)
            hasWsUpdateRef.current = false
            return undefined
        }

        setBookTicker(null)
        hasWsUpdateRef.current = false
        const requestId = ++requestIdRef.current

        // 先拉订单簿快照填买卖一，避免 WS 未到前一直显示 --
        getStockMarketOrderbook(symbol, { depth: SNAPSHOT_DEPTH })
            .then((res) => {
                if (requestId !== requestIdRef.current) return
                if (hasWsUpdateRef.current) return
                if (res?.extra?.code !== 0 || !res?.data) return

                const next = pickBestFromOrderbook(res.data, symbol)
                if (next) setBookTicker(next)
            })
            .catch((error) => {
                console.warn('[useSpotBookTicker] fetch orderbook snapshot failed:', error)
            })

        const unsubscribe = spotSocketGateway.subscribeBookTicker(symbol, (next) => {
            hasWsUpdateRef.current = true
            setBookTicker(next)
        })

        return () => {
            requestIdRef.current += 1
            unsubscribe()
        }
    }, [symbol, isFocused])

    return bookTicker
}
