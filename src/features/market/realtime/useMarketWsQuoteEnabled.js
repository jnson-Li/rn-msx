import { useSelector } from 'react-redux'

import { isMarketListMiniTickerMode } from './marketQuoteConfig'

/**
 * 首页 / 行情 / 弹窗列表是否用 miniTickerStore 覆盖价格（并关闭列表价格 HTTP 轮询）。
 *
 * MARKET_LIST_QUOTE_SOURCE === 'miniTicker'（固定模式）：
 * - 恒为 true；MiniTickerBootstrap 始终订阅；UI 始终走 quoteMap
 *
 * MARKET_LIST_QUOTE_SOURCE === 'httpPolling'（兼容模式）：
 * - 仅当 v2 白名单 ready 且非空时为 true，否则回退 HTTP 轮询
 *
 * 注意：App 级总开关，不按单个 symbol 判断；单品种见 useContractWsVersion(symbol)。
 */
export function useMarketWsQuoteEnabled() {
    const status = useSelector((state) => state.contractWsV2.status)
    const configBySymbol = useSelector((state) => state.contractWsV2.configBySymbol)

    if (isMarketListMiniTickerMode()) {
        return true
    }

    if (status !== 'ready') return false

    return Object.keys(configBySymbol || {}).length > 0
}

/** 非 hook 场景（useMarketPolling、MiniTickerBootstrap 等） */
export function selectMarketWsQuoteEnabled(state) {
    if (isMarketListMiniTickerMode()) {
        return true
    }

    if (state?.contractWsV2?.status !== 'ready') return false
    return Object.keys(state?.contractWsV2?.configBySymbol || {}).length > 0
}
