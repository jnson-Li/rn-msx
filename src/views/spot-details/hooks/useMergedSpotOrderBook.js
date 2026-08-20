import { useSpotOrderBookVersion } from '@/features/trade/shared/hooks/useSpotOrderBookVersion'

import { useSpotOrderBook } from './useSpotOrderBook'
import { useSpotOrderBookV1 } from './useSpotOrderBookV1'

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

/**
 * 现货订单簿门面（RWA / 数字货币）：白名单内走 v2 增量，否则走 v1 假盘全量。
 * loading 期间不订阅，返回空盘口。
 */
export function useMergedSpotOrderBook(symbol) {
    const { version, isV2 } = useSpotOrderBookVersion(symbol)

    const activeSymbol = version === 'loading' || !symbol ? null : symbol
    const v2Symbol = isV2 ? activeSymbol : null
    const v1Symbol = !isV2 && version === 'v1' ? activeSymbol : null

    const v2 = useSpotOrderBook(v2Symbol)
    const v1 = useSpotOrderBookV1(v1Symbol)

    if (version === 'loading' || !symbol) {
        return EMPTY
    }

    if (isV2) {
        return {
            ...v2,
            serverAggregated: false,
            isV2: true,
        }
    }

    return {
        ...v1,
        isV2: false,
    }
}
