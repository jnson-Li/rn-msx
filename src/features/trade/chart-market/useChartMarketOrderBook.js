import { useMergedContractOrderBook } from '@/features/trade/contract/hooks/useMergedContractOrderBook'
import { useMergedSpotOrderBook } from '@/views/spot-details/hooks/useMergedSpotOrderBook'

export const CHART_MARKET_SOURCES = {
    RWA_SPOT: 'rwa',
    CRYPTO_SPOT: 'cryptoSpot',
    RWA_CONTRACT: 'rwaContract',
    CRYPTO_CONTRACT: 'cryptoContract',
}

const EMPTY = {
    steps: [],
    selectedStep: null,
    setSelectedStep: () => {},
    asks: [],
    bids: [],
    latestPrice: null,
    serverAggregated: false,
    isV2: false,
}

export function isChartMarketSpotSource(source) {
    return source === CHART_MARKET_SOURCES.RWA_SPOT || source === CHART_MARKET_SOURCES.CRYPTO_SPOT
}

export function isChartMarketContractSource(source) {
    return (
        source === CHART_MARKET_SOURCES.RWA_CONTRACT ||
        source === CHART_MARKET_SOURCES.CRYPTO_CONTRACT
    )
}

/**
 * K 线详情订单簿门面，对齐各交易页实现：
 *
 * 现货（RWA / 数字货币）
 *   白名单 v2：useSpotOrderBook，HTTP 快照 + WS @order_book_update 增量
 *   非白名单 v1：useSpotOrderBookV1，HTTP 快照 + WS @order_book{depth}@{interval} 全量替换
 *
 * 合约（RWA / 币币）
 *   白名单 v2：futures REST + contractV2 @order_book_update 增量
 *   非白名单 v1：co REST + tradeSocket @depth@stock / @depth@spot 增量
 */
export function useChartMarketOrderBook({ source, symbol, contractType } = {}) {
    const spotSymbol = isChartMarketSpotSource(source) ? symbol : null
    const contractSymbol = isChartMarketContractSource(source) ? symbol : null

    const spot = useMergedSpotOrderBook(spotSymbol)
    const contract = useMergedContractOrderBook({
        symbol: contractSymbol,
        contractType: contractSymbol ? contractType : null,
    })

    if (isChartMarketSpotSource(source)) return spot
    if (isChartMarketContractSource(source)) return contract
    return EMPTY
}
