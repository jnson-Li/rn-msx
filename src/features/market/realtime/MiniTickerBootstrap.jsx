import { useEffect } from 'react'
import { AppState } from 'react-native'
import { useSelector } from 'react-redux'

import contractV2SocketGateway from '@/features/trade/shared/services/contractV2SocketGateway'
import spotSocketGateway from '@/views/spot-details/services/spotSocketGateway'
import { miniTickerStore } from './miniTickerStore'
import { MINI_TICKER_MARKET } from './resolveWsSymbol'
import { selectMarketWsQuoteEnabled } from './useMarketWsQuoteEnabled'

/**
 * App 级 miniTicker 订阅（仅此入口订 !miniTicker@arr@3000ms）：
 * - 合约：既有 /api/v1/futures/ws（contractV2SocketGateway，其它 ticker/kline 等不变）
 * - 现货：既有 /api/v1/spot/ws（spotSocketGateway）
 * 分仓写入 miniTickerStore；列表按 resolveMiniTickerMarket 取仓
 * （接口 category=crypto → futures；crypto_spot → spot）。
 */
export default function MiniTickerBootstrap() {
    const isWsQuoteEnabled = useSelector(selectMarketWsQuoteEnabled)

    useEffect(() => {
        if (!isWsQuoteEnabled) {
            miniTickerStore.reset()
            return undefined
        }

        const unsubscribeFutures = contractV2SocketGateway.subscribeMiniTickerArr((items) => {
            miniTickerStore.upsertBatch(items, MINI_TICKER_MARKET.FUTURES)
        })
        const unsubscribeSpot = spotSocketGateway.subscribeMiniTickerArr((items) => {
            miniTickerStore.upsertBatch(items, MINI_TICKER_MARKET.SPOT)
        })

        return () => {
            unsubscribeFutures()
            unsubscribeSpot()
            miniTickerStore.reset()
        }
    }, [isWsQuoteEnabled])

    useEffect(() => {
        if (!isWsQuoteEnabled) return undefined

        const subscription = AppState.addEventListener('change', (nextState) => {
            if (nextState === 'background') {
                miniTickerStore.reset()
            }
        })

        return () => subscription.remove()
    }, [isWsQuoteEnabled])

    return null
}
