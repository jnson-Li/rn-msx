import { useEffect, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import spotSocketGateway from '../services/spotSocketGateway'

/**
 * MSX 现货实时 ticker。
 * 订阅 spot 专用 WS 的 {symbol}@ticker，返回最新价/24h 涨跌等字段。
 * 与盘口、订单簿共用同一条网关订阅（引用计数，不重复建连）。
 *
 * ticker.result 字段：
 *  c 最新价 / o 24h开盘 / h 24h最高 / l 24h最低
 *  p 24h价格变动 / P 24h涨跌幅% / w 24h加权均价 / v 24h成交量 / q 24h成交额
 */
export function useSpotTicker(symbol) {
    const isFocused = useIsFocused()
    const [ticker, setTicker] = useState(null)

    const streamSymbol = String(symbol || '')
        .replace(/\.M$/i, '')
        .toUpperCase()

    useEffect(() => {
        if (!streamSymbol || !isFocused) {
            setTicker(null)
            return undefined
        }

        setTicker(null)
        const stream = `${streamSymbol}@ticker`
        const unsubscribe = spotSocketGateway.subscribeStream(stream, (message) => {
            const result = message?.result
            if (!result) return
            setTicker({
                symbol: result.s,
                latestPrice: result.c,
                open: result.o,
                high: result.h,
                low: result.l,
                change: result.p,
                changePercent: result.P,
                weightedAvgPrice: result.w,
                volume: result.v,
                quoteVolume: result.q,
                tradeCount: result.n,
                eventTime: result.E,
            })
            // console.log('最新行情数据>>>>>>>>', result)
        })

        return () => unsubscribe()
    }, [streamSymbol, isFocused])

    return ticker
}
