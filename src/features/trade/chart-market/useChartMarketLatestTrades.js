import { useCallback } from 'react'

import { getFuturesMarketTrades } from '@/api/contract'
import { getStockMarketTrades } from '@/api/us-trade'
import {
    isChartMarketContractSource,
    isChartMarketSpotSource,
} from '@/features/trade/chart-market/useChartMarketOrderBook'
import { useLatestTradesFeed } from '@/features/trade/chart-market/useLatestTradesFeed'
import contractV2SocketGateway from '@/features/trade/shared/services/contractV2SocketGateway'
import spotSocketGateway from '@/views/spot-details/services/spotSocketGateway'

/**
 * K 线详情最新成交门面：
 *   rwa / cryptoSpot           — stock REST + spot WS @trade
 *   rwaContract / cryptoContract — futures REST + contract v2 WS @trade
 */
export function useChartMarketLatestTrades({ source, symbol } = {}) {
    const isSpot = isChartMarketSpotSource(source)
    const isContract = isChartMarketContractSource(source)

    const fetchSnapshot = useCallback(
        (sym, params) => {
            if (isSpot) return getStockMarketTrades(sym, params)
            if (isContract) return getFuturesMarketTrades(sym, params)
            return Promise.resolve(null)
        },
        [isSpot, isContract],
    )

    const subscribe = useCallback(
        (sym, callback) => {
            if (isSpot) return spotSocketGateway.subscribeTrade(sym, callback)
            if (isContract) return contractV2SocketGateway.subscribeTrade(sym, callback)
            return () => {}
        },
        [isSpot, isContract],
    )

    const subscribeStatus = useCallback(
        (callback) => {
            if (isSpot) return spotSocketGateway.subscribeStatus(callback)
            if (isContract) return contractV2SocketGateway.subscribeStatus(callback)
            return () => {}
        },
        [isSpot, isContract],
    )

    return useLatestTradesFeed({
        symbol: isSpot || isContract ? symbol : null,
        fetchSnapshot: isSpot || isContract ? fetchSnapshot : null,
        subscribe: isSpot || isContract ? subscribe : null,
        subscribeStatus: isSpot || isContract ? subscribeStatus : null,
    })
}
