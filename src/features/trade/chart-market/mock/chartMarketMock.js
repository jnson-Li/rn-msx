/**
 * K 线行情页订单簿 / 最新成交 mock。
 *
 * USE_CHART_MARKET_MOCK=true 时 ChartMarketPanel 使用本文件数据。
 * 接真实数据时关掉开关，并按产品接入下方 REST / WS。
 *
 * ---------------------------------------------------------------------------
 * 订单簿
 * ---------------------------------------------------------------------------
 * 数字货币现货 / RWA 现货
 *   REST: GET /api/v1/stock/market/orderbook/{symbol}
 *         GET /api/v1/stock/market/price-steps/{symbol}
 *         （api: getStockMarketOrderbook / getStockMarketPriceSteps）
 *   WS:   spotSocketGateway `{symbol}@order_book_update`
 *         可参考 useSpotOrderBook 的快照+增量合并
 *
 * RWA 合约 / 币币合约
 *   REST: GET /api/v1/futures/market/orderbook/{symbol}
 *         GET /api/v1/futures/market/price-steps/{symbol}
 *         （api: getContractOrderbookSnapshot / getContractOrderbookSteps, isV2）
 *   WS:   contractV2SocketGateway `{symbol}@order_book_update` + `@book_ticker`
 *         可参考 ContractOrderBookContainer / useTradeRealtimeMarket
 *
 * ---------------------------------------------------------------------------
 * 最新成交
 * ---------------------------------------------------------------------------
 * RWA 现货
 *   REST: GET /api/v1/stockhome/trades/latest?symbol=
 *         （api: stockhomeTradesLatest）
 *   实时: 现有 RecentTrades 靠 emitter.on('kline') 拼 trade tick，无独立 @trade；
 *         且缺 side 字段，需确认 REST/WS 是否返回 side / isBuyerMaker
 *
 * 数字货币现货
 *   未见专用 latest-trades API；需确认是否复用 stockhome，
 *   或新增 /api/v1/stock/market/trades/{symbol} + `{symbol}@trade` / `@aggTrade`
 *
 * 合约
 *   未见公开成交列表（/api/v1/co/stock/order/trade 偏用户成交）；
 *   需后端提供 futures public trades REST + WS（建议 `{symbol}@trade`）
 *
 * 统一字段约定：
 *   订单簿档位: [price, amount]
 *   成交: { time, side: 'buy'|'sell', price, quantity, ts? }
 */

export const USE_CHART_MARKET_MOCK = true

export const MOCK_ORDER_BOOK_STEPS = ['0.01', '0.1', '1.0', '10', '100']

const MOCK_ROW_COUNT = 19

function buildAskLevels(basePrice, count) {
    const levels = []
    for (let i = 0; i < count; i += 1) {
        const price = (basePrice + i * 0.08).toFixed(2)
        const amount = (0.0012 + (i % 5) * 0.0003).toFixed(4)
        levels.push([price, amount])
    }
    return levels
}

function buildBidLevels(basePrice, count) {
    const levels = []
    for (let i = 0; i < count; i += 1) {
        const price = (basePrice - i * 0.08).toFixed(2)
        const amount = (0.0012 + (i % 5) * 0.0003).toFixed(4)
        levels.push([price, amount])
    }
    return levels
}

function buildTrades(basePrice, count) {
    const list = []
    const now = Date.now()
    for (let i = 0; i < count; i += 1) {
        const ts = now - i * 1000
        const d = new Date(ts)
        const hh = String(d.getHours()).padStart(2, '0')
        const mm = String(d.getMinutes()).padStart(2, '0')
        const ss = String(d.getSeconds()).padStart(2, '0')
        list.push({
            time: `${hh}:${mm}:${ss}`,
            side: i % 5 === 4 ? 'sell' : 'buy',
            price: basePrice.toFixed(2),
            quantity: (0.0009231 + (i % 3) * 0.00001).toFixed(7),
            ts,
        })
    }
    return list
}

/**
 * @param {{ symbol?: string, basePrice?: number }} [options]
 */
export function getChartMarketMock(options = {}) {
    const basePrice = Number(options.basePrice) > 0 ? Number(options.basePrice) : 63871.2

    return {
        steps: MOCK_ORDER_BOOK_STEPS,
        selectedStep: '1.0',
        // asks: 卖盘，价低（最优）在前，对应左栏从上到下
        asks: buildAskLevels(basePrice + 0.08, MOCK_ROW_COUNT),
        // bids: 买盘，价高（最优）在前，对应右栏从上到下
        bids: buildBidLevels(basePrice, MOCK_ROW_COUNT),
        trades: buildTrades(Number((basePrice + 0.04).toFixed(2)), 12),
    }
}
