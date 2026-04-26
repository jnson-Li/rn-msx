import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'
import { useSelector } from 'react-redux'

import { emitter } from '@/utils/bus'
import { pubSub } from '@/views/contract/utils/pubsub'
import tradingSocketService from '@/views/contract/utils/socketservice'

const ORDER_BOOK_FLUSH_MS = 120
const ORDER_BOOK_MAX_LEVELS = 24

const hasValue = (value) => value !== undefined && value !== null && value !== ''

function normalizeResolution(value) {
    return value === 'time' ? '1m' : value || '15m'
}

function resolveQuoteSubscription({ mode, symbol, resolution }) {
    if (!symbol) return null

    if (mode === 'spot') {
        return {
            socketSymbol: symbol,
            socketType: symbol.includes('.HK') ? 2 : symbol.includes('USDT') ? 3 : 1,
            resolution,
        }
    }

    if (mode === 'rwaContract') {
        return {
            socketSymbol: symbol,
            socketType: 1,
            resolution,
        }
    }

    return {
        socketSymbol: symbol,
        socketType: 3,
        resolution,
    }
}

function resolveDepthStream(mode, symbol) {
    if (!symbol || mode === 'spot') return null
    if (mode === 'rwaContract') return `${symbol}@depth@stock`
    return `${symbol}@depth@spot`
}

function sortOrderLevels(levels, side) {
    return [...levels].sort((prev, next) => {
        const prevPrice = Number(prev?.[0] || 0)
        const nextPrice = Number(next?.[0] || 0)
        return side === 'ask' ? prevPrice - nextPrice : nextPrice - prevPrice
    })
}

function mergeOrderLevels(previousLevels, updates, side) {
    const levelMap = new Map(
        (previousLevels || []).map(([price, amount]) => [String(price), String(amount)]),
    )

    ;(updates || []).forEach(([price, amount]) => {
        const priceKey = String(price)
        const amountValue = String(amount)

        if (!priceKey) return

        if (Number(amountValue) <= 0) {
            levelMap.delete(priceKey)
            return
        }

        levelMap.set(priceKey, amountValue)
    })

    return sortOrderLevels(
        Array.from(levelMap.entries()).map(([price, amount]) => [price, amount]),
        side,
    ).slice(0, ORDER_BOOK_MAX_LEVELS)
}

function normalizeQuoteData(data, subscription, mode) {
    return {
        raw: data,
        latestPrice: data.close,
        change: data.change,
        changePercent: data.change_prec,
        symbol: subscription?.socketSymbol,
        mode,
    }
}

export function useTradeRealtimeMarket({ mode, symbol }) {
    const isFocused = useIsFocused()
    const period = useSelector((state) => state.user.period)
    const resolution = normalizeResolution(period)

    const [market, setMarket] = useState(null)
    const [orderBook, setOrderBook] = useState(null)
    const [isConnected, setIsConnected] = useState(false)

    const orderBookRef = useRef(null)
    const pendingOrderBookRef = useRef(null)
    const orderBookFlushTimerRef = useRef(null)
    const connectionStatusTimerRef = useRef(null)

    const quoteSubscription = useMemo(
        () => resolveQuoteSubscription({ mode, symbol, resolution }),
        [mode, symbol, resolution],
    )
    const depthStream = useMemo(() => resolveDepthStream(mode, symbol), [mode, symbol])

    useEffect(() => {
        orderBookRef.current = orderBook
    }, [orderBook])

    const handleQuoteData = useCallback(
        (data) => {
            if (!data || !quoteSubscription) return

            const hasQuoteFields =
                hasValue(data.close) || hasValue(data.change) || hasValue(data.change_prec)
            if (!hasQuoteFields) return

            const nextMarket = normalizeQuoteData(data, quoteSubscription, mode)
            setMarket(nextMarket)

            emitter.emit('kline', data)
            if (mode === 'spot') {
                pubSub.publish('RwaRealTime', data)
            } else {
                pubSub.publish('RealTimeData', data)
            }
        },
        [mode, quoteSubscription],
    )

    const flushPendingOrderBook = useCallback(() => {
        orderBookFlushTimerRef.current = null

        if (!pendingOrderBookRef.current) return

        const nextOrderBook = pendingOrderBookRef.current
        pendingOrderBookRef.current = null
        orderBookRef.current = nextOrderBook
        setOrderBook(nextOrderBook)
    }, [])

    const handleDepthData = useCallback(
        (data) => {
            if (!data || data.action !== 'order_book_update') return

            const previous = pendingOrderBookRef.current || orderBookRef.current
            const nextOrderBook = {
                asks: mergeOrderLevels(previous?.asks, data.a || [], 'ask'),
                bids: mergeOrderLevels(previous?.bids, data.b || [], 'bid'),
                midPrice: data.currentPrice || previous?.midPrice || null,
                midPriceSub: data.currentPrice || previous?.midPriceSub || null,
                step: data.step || previous?.step,
                symbol: data.s || previous?.symbol,
                lastUpdateIdStart: data.U ?? previous?.lastUpdateIdStart,
                lastUpdateIdEnd: data.u ?? previous?.lastUpdateIdEnd,
                raw: data,
            }

            pendingOrderBookRef.current = nextOrderBook

            if (orderBookFlushTimerRef.current) return

            orderBookFlushTimerRef.current = setTimeout(flushPendingOrderBook, ORDER_BOOK_FLUSH_MS)
        },
        [flushPendingOrderBook],
    )

    useEffect(() => {
        if (!isFocused) return

        tradingSocketService
            .connect()
            .then(() => setIsConnected(true))
            .catch((error) => {
                setIsConnected(false)
                console.warn('[useTradeRealtimeMarket] connect failed:', error)
            })

        connectionStatusTimerRef.current = setInterval(() => {
            setIsConnected(tradingSocketService.getConnectionStatus())
        }, 3000)

        return () => {
            if (connectionStatusTimerRef.current) {
                clearInterval(connectionStatusTimerRef.current)
                connectionStatusTimerRef.current = null
            }
            tradingSocketService.disconnect(1000, 'Trade page blurred')
            setIsConnected(false)
        }
    }, [isFocused])

    useEffect(() => {
        if (!isFocused || !quoteSubscription) {
            setMarket(null)
            return
        }

        setMarket(null)

        const unsubscribe = tradingSocketService.subscribe(
            quoteSubscription.socketSymbol,
            quoteSubscription.socketType,
            quoteSubscription.resolution,
            handleQuoteData,
            [],
        )

        return () => {
            unsubscribe?.()
        }
    }, [handleQuoteData, isFocused, quoteSubscription])

    useEffect(() => {
        if (!isFocused || !depthStream) {
            setOrderBook(null)
            orderBookRef.current = null
            pendingOrderBookRef.current = null
            return
        }

        setOrderBook(null)
        orderBookRef.current = null
        pendingOrderBookRef.current = null

        const unsubscribe = tradingSocketService.subscribeDepth(depthStream, handleDepthData)

        return () => {
            unsubscribe?.()

            if (orderBookFlushTimerRef.current) {
                clearTimeout(orderBookFlushTimerRef.current)
                orderBookFlushTimerRef.current = null
            }

            orderBookRef.current = null
            pendingOrderBookRef.current = null
        }
    }, [depthStream, handleDepthData, isFocused])

    useEffect(() => {
        return () => {
            if (orderBookFlushTimerRef.current) {
                clearTimeout(orderBookFlushTimerRef.current)
                orderBookFlushTimerRef.current = null
            }

            if (connectionStatusTimerRef.current) {
                clearInterval(connectionStatusTimerRef.current)
                connectionStatusTimerRef.current = null
            }
        }
    }, [])

    return {
        market,
        orderBook,
        isConnected,
        quoteSubscription,
        depthStream,
    }
}
