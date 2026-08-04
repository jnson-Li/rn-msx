/**
 * 交易页 / K 线详情用于开盘倒计时卸载的专用 ticker 来源。
 * 不含行情列表 miniTicker（避免用错 WS）。
 */
export const DEDICATED_TRADE_TICKER_SOURCE = {
    /** 数字货币现货：spotSocketGateway `{symbol}@ticker` */
    SPOT_TICKER: 'spot@ticker',
    /** RWA 现货等：tradeSocketGateway 当前币对 quote */
    TRADE_QUOTE: 'trade@quote',
    /** 合约 v2：contractV2SocketGateway `{symbol}@ticker` */
    CONTRACT_V2_TICKER: 'contractV2@ticker',
}

const ALLOWED = new Set(Object.values(DEDICATED_TRADE_TICKER_SOURCE))

/** 列表 miniTicker 缓存种子，不可用于详情倒计时卸载 */
export const LIST_MINI_TICKER_SOURCE = 'miniTickerStore'

/**
 * 是否为交易/详情专用币对 ticker 推送（可卸载倒计时）。
 * @param {object|null|undefined} ticker
 */
export function isDedicatedTradeTicker(ticker) {
    if (!ticker || typeof ticker !== 'object') return false
    const source = ticker._source
    if (source === LIST_MINI_TICKER_SOURCE) return false
    if (source == null || source === '') return false
    return ALLOWED.has(source)
}

export default isDedicatedTradeTicker
