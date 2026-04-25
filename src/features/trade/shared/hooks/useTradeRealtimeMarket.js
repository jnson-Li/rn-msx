import { useCallback, useEffect, useMemo, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'
import { useSelector } from 'react-redux'

import { emitter } from '@/utils/bus'
import { pubSub } from '@/views/contract/utils/pubsub'
import tradingSocketService from '@/views/contract/utils/socketservice'

const hasValue = (value) => value !== undefined && value !== null && value !== ''

function normalizeResolution(value) {
    return value === 'time' ? '1m' : value || '15m'
}

function resolveSpotSType(symbol = '') {
    if (symbol.includes('.HK')) return 2
    if (symbol.includes('USDT')) return 3
    return 1
}

function resolveTradeSubscription({ mode, symbol, resolution }) {
    if (!symbol) return null

    if (mode === 'spot' || mode == 'rwaContract') {
        return {
            socketSymbol: symbol,
            socketType: 1, //现货 和 rwa合约
            resolution,
        }
    }

    //  币币合约
    return {
        socketSymbol: symbol,
        socketType: 3, //合约
        resolution,
    }
}

export function useTradeRealtimeMarket({ mode, symbol }) {
    const isFocused = useIsFocused()
    const period = useSelector((state) => state.user.period)
    const resolution = normalizeResolution(period)
    const [market, setMarket] = useState(null)
    const [isConnected, setIsConnected] = useState(false)

    const subscription = useMemo(
        () => resolveTradeSubscription({ mode, symbol, resolution }),
        [mode, resolution, symbol],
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

        const timer = setInterval(() => {
            setIsConnected(tradingSocketService.getConnectionStatus())
        }, 3000)

        return () => {
            clearInterval(timer)
            tradingSocketService.disconnect(1000, 'Trade page blurred')
            setIsConnected(false)
        }
    }, [isFocused])

    const handleSocketData = useCallback(
        (data) => {
            if (!data || !subscription) return

            const hasQuoteFields =
                hasValue(data.close) || hasValue(data.change) || hasValue(data.change_prec)
            if (!hasQuoteFields) return

            setMarket({
                raw: data,
                latestPrice: data.close,
                change: data.change,
                changePercent: data.change_prec,
                symbol: subscription.socketSymbol,
                mode,
            })
            emitter.emit('kline', data)

            if (mode === 'spot') {
                pubSub.publish('RwaRealTime', data)
            } else {
                pubSub.publish('RealTimeData', data)
            }
        },
        [mode, subscription],
    )

    useEffect(() => {
        if (!isFocused || !subscription) {
            setMarket(null)
            return
        }

        setMarket(null)

        const unsubscribe = tradingSocketService.subscribe(
            subscription.socketSymbol,
            subscription.socketType,
            subscription.resolution,
            handleSocketData,
            [],
        )

        return () => {
            unsubscribe?.()
        }
    }, [handleSocketData, isFocused, subscription])

    return {
        market,
        isConnected,
        subscription,
    }
}
