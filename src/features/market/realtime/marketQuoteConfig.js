/**
 * 列表行情数据源（首页 / 行情 / 弹窗）。
 *
 * - 'miniTicker'：固定走 v2 WS !miniTicker + miniTickerStore 覆盖价格；列表 HTTP 只拉元数据，不轮询价格
 * - 'httpPolling'：走原有 getMarketList + 定时 silent 刷新（含价格）
 *
 * 仅影响列表页价格展示与 useMarketPolling 轮询；交易页单品种 ticker / 订单簿仍由 useContractWsVersion 决定 v1/v2。
 */
export const MARKET_LIST_QUOTE_SOURCE = 'miniTicker'

export function isMarketListMiniTickerMode() {
    return MARKET_LIST_QUOTE_SOURCE === 'miniTicker'
}
