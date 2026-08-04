import { useEffect, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { getStockMarketTicker } from '@/api/us-trade'
import { DEDICATED_TRADE_TICKER_SOURCE } from '@/features/opening-countdown/tradeTickerSources'
import { normalizeOpenStatus } from '@/features/opening-countdown/openingFields'

import spotSocketGateway from '../services/spotSocketGateway'

/**
 * MSX 现货实时 ticker。
 * 订阅 spot 专用 WS 的 {symbol}@ticker，返回最新价/24h 涨跌等字段。
 * 与盘口、订单簿共用同一条网关订阅（引用计数，不重复建连）。
 *
 * WS 未推送时用 REST `/api/v1/stock/market/ticker/{symbol}` 的 close 兜底最新价
 *（不使用 miniTickerStore 种子；HTTP 结果不可用于开盘倒计时卸载）。
 *
 * ticker.result 字段：
 *  c 最新价 / o 24h开盘 / h 24h最高 / l 24h最低
 *  p 24h价格变动 / P 24h涨跌幅% / w 24h加权均价 / v 24h成交量 / q 24h成交额
 */

const HTTP_TICKER_SOURCE = 'http@stock/market/ticker'

function hasPrice(value) {
    return value !== undefined && value !== null && value !== ''
}

/** REST ticker → 仅作价格兜底，_source 非专用 WS，倒计时门闸不会据此卸载 */
function mapHttpTickerResult(data, symbol) {
    if (!data || !hasPrice(data.close)) return null
    return {
        symbol: data.symbol || symbol,
        latestPrice: data.close,
        open: data.open,
        high: data.high,
        low: data.low,
        change: data.priceChange,
        changePercent: data.priceChangePct,
        weightedAvgPrice: data.weightedAvgPrice,
        volume: data.volume,
        quoteVolume: data.quoteVolume,
        tradeCount: data.tradeCount,
        eventTime: data.updateTime,
        _source: HTTP_TICKER_SOURCE,
    }
}

function mapWsTickerResult(result) {
    const openStatus = normalizeOpenStatus(result?.open_status ?? result?.openStatus)
    const openTimeRaw = result?.open_time ?? result?.openTime
    const openTimeNum = Number(openTimeRaw)
    return {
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
        openStatus,
        open_status: openStatus,
        openTime: Number.isFinite(openTimeNum) && openTimeNum > 0 ? openTimeNum : undefined,
        open_time: Number.isFinite(openTimeNum) && openTimeNum > 0 ? openTimeNum : undefined,
        _source: DEDICATED_TRADE_TICKER_SOURCE.SPOT_TICKER,
    }
}

export function useSpotTicker(symbol) {
    const isFocused = useIsFocused()
    const streamSymbol = String(symbol || '')
        .replace(/\.M$/i, '')
        .toUpperCase()

    const [ticker, setTicker] = useState(null)
    const hasWsTickerRef = useRef(false)

    useEffect(() => {
        if (!streamSymbol || !isFocused) {
            hasWsTickerRef.current = false
            setTicker(null)
            return undefined
        }

        hasWsTickerRef.current = false
        setTicker(null)

        let cancelled = false

        getStockMarketTicker(streamSymbol)
            .then((res) => {
                if (cancelled || hasWsTickerRef.current) return
                if (res?.extra?.code !== 0 || !res?.data) return
                const mapped = mapHttpTickerResult(res.data, streamSymbol)
                if (mapped) setTicker(mapped)
            })
            .catch((error) => {
                if (!cancelled) {
                    console.warn('[useSpotTicker] fetch market ticker failed:', error)
                }
            })

        const stream = `${streamSymbol}@ticker`
        const unsubscribe = spotSocketGateway.subscribeStream(stream, (message) => {
            const result = message?.result
            if (!result) return
            hasWsTickerRef.current = true
            setTicker(mapWsTickerResult(result))
        })

        return () => {
            cancelled = true
            unsubscribe()
        }
    }, [streamSymbol, isFocused])

    return ticker
}
