/**
 * 列表行情数据源（首页 / 行情 / 弹窗）。
 *
 * - 'miniTicker'：订 !miniTicker@arr@3000ms，分仓覆盖价格；列表 HTTP 只拉元数据，不轮询价格
 *   · 合约：既有 /api/v1/futures/ws → store.futures
 *   · 现货：既有 /api/v1/spot/ws → store.spot
 *   · 取价按 product / 分类走 resolveMiniTickerMarket
 *     （接口 category=crypto → futures；crypto_spot → spot）
 * - 'httpPolling'：走原有 getMarketList + 定时 silent 刷新（含价格）
 *
 * 仅影响列表页价格展示与 useMarketPolling 轮询；交易页单品种 ticker / 订单簿 / K 线仍走原 futures 或现货详情链路，不由此开关改动。
 */
export const MARKET_LIST_QUOTE_SOURCE = 'miniTicker'

export function isMarketListMiniTickerMode() {
    return MARKET_LIST_QUOTE_SOURCE === 'miniTicker'
}
