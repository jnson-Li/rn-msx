import { useEffect, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import spotSocketGateway from '../services/spotSocketGateway'

/**
 * MSX 现货实时 K 线。
 * 订阅 spot WS 的 {symbol}@kline_{interval}，返回归一化后的 OHLC。
 */

export function useSpotKline(symbol, interval) {
    const isFocused = useIsFocused()
    const [kline, setKline] = useState(null)

    useEffect(() => {
        if (!symbol || !interval || !isFocused) {
            setKline(null)
            return undefined
        }

        setKline(null)
        const unsubscribe = spotSocketGateway.subscribeKline(symbol, interval, (next) => {
            setKline(next)
        })

        return () => unsubscribe()
    }, [symbol, interval, isFocused])

    return kline
}
