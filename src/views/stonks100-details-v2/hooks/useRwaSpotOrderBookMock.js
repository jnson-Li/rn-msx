import { useCallback, useMemo, useState } from 'react'

/**
 * RWA 现货交易页右侧订单簿 mock。
 *
 * USE_RWA_SPOT_ORDERBOOK_MOCK=true 时 Transaction 使用本 hook。
 * 接真实数据时关掉开关，改为 useSpotOrderBook（或同等逻辑），接口如下：
 *
 * ---------------------------------------------------------------------------
 * REST
 * ---------------------------------------------------------------------------
 * GET /api/v1/stock/market/orderbook/{symbol}
 *   api: getStockMarketOrderbook（src/api/us-trade.js）
 *   用途: 深度快照（asks/bids，建议 depth=100, with_id=true）
 *
 * GET /api/v1/stock/market/price-steps/{symbol}
 *   api: getStockMarketPriceSteps
 *   用途: 盘口价位步进列表
 *
 * GET /api/v1/stock/market/ticker/{symbol}（可选）
 *   api: getStockMarketTicker
 *   用途: mid/最新价兜底
 *
 * ---------------------------------------------------------------------------
 * WebSocket（与数字货币现货同源）
 * ---------------------------------------------------------------------------
 * spotSocketGateway（src/views/spot-details/services/spotSocketGateway.js）
 *   {symbol}@order_book_update  订单簿增量
 *   {symbol}@ticker             最新价
 *   {symbol}@book_ticker        买一/卖一（可选）
 *
 * 合并逻辑可直接复用：
 *   useSpotOrderBook + spotOrderBookMerge（快照 + 增量 U/u 校验）
 *   展示层复用 MsxSpotOrderBook（按步进聚合后交给 ContractOrderBook）
 *
 * 字段约定：asks/bids 为 [price, amount][]，按价格降序；
 * selectedStep 为步进字符串（如 "0.01" / "1.0"）。
 */

export const USE_RWA_SPOT_ORDERBOOK_MOCK = true

const MOCK_STEPS = ['0.01', '0.1', '1.0', '10']
const MOCK_LEVEL_COUNT = 40

function buildAskLevels(bestAsk, count) {
    const levels = []
    for (let i = 0; i < count; i += 1) {
        // 价高在前，最优卖价（最低）在末尾，符合 ContractOrderBook / pickBestAsk
        const price = (bestAsk + (count - 1 - i) * 0.01).toFixed(2)
        const amount = (0.12 + (i % 7) * 0.05).toFixed(4)
        levels.push([price, amount])
    }
    return levels
}

function buildBidLevels(bestBid, count) {
    const levels = []
    for (let i = 0; i < count; i += 1) {
        // 价高在前，最优买价在开头，符合 pickBestBid
        const price = (bestBid - i * 0.01).toFixed(2)
        const amount = (0.15 + (i % 7) * 0.04).toFixed(4)
        levels.push([price, amount])
    }
    return levels
}

function resolveBasePrice(symbol, basePrice) {
    const fromProp = Number(basePrice)
    if (Number.isFinite(fromProp) && fromProp > 0) return fromProp
    const raw = String(symbol || '').toUpperCase()
    if (raw.includes('TSLA')) return 409.14
    if (raw.includes('AAPL')) return 198.5
    return 100.0
}

/**
 * @param {string} [symbol]
 * @param {{ basePrice?: number|string }} [options]
 */
export function useRwaSpotOrderBookMock(symbol, options = {}) {
    const basePrice = resolveBasePrice(symbol, options.basePrice)

    const mockBook = useMemo(() => {
        const bestAsk = Number((basePrice + 0.02).toFixed(2))
        const bestBid = Number(basePrice.toFixed(2))
        return {
            steps: MOCK_STEPS,
            asks: buildAskLevels(bestAsk, MOCK_LEVEL_COUNT),
            bids: buildBidLevels(bestBid, MOCK_LEVEL_COUNT),
            latestPrice: String(basePrice),
            defaultStep: MOCK_STEPS[0],
        }
    }, [basePrice])

    const [selectedStep, setSelectedStep] = useState(null)

    const handleSetSelectedStep = useCallback((step) => {
        setSelectedStep(step)
    }, [])

    return {
        steps: mockBook.steps,
        selectedStep: selectedStep ?? mockBook.defaultStep,
        setSelectedStep: handleSetSelectedStep,
        asks: mockBook.asks,
        bids: mockBook.bids,
        latestPrice: mockBook.latestPrice,
    }
}
