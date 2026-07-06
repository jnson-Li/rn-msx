import { normalizeMiniTickerSymbol } from './resolveWsSymbol'
import { isValidMiniTickerClose } from './miniTickerUtils'

/**
 * 把 WS miniTickerArr 单条数据归一化为内部结构。
 * @param {object} item
 * @returns {import('./miniTickerStore').MiniTickerQuote | null}
 */
export function normalizeMiniTickerItem(item) {
    if (!item || item.s == null) return null

    const symbol = normalizeMiniTickerSymbol(item.s)
    if (!symbol) return null

    return {
        symbol,
        close: String(item.c ?? ''),
        open: String(item.o ?? ''),
        high: String(item.h ?? ''),
        low: String(item.l ?? ''),
        volume: String(item.v ?? ''),
        pricePct: String(item.P ?? ''),
        time: Number(item.E) || 0,
    }
}

/** 把 v2 WS 消息体转成归一化数组。 */
export function normalizeV2MiniTickerArr(message) {
    const arr = message?.data
    if (!Array.isArray(arr)) return []

    const result = []
    for (const item of arr) {
        const normalized = normalizeMiniTickerItem(item)
        if (normalized) result.push(normalized)
    }
    return result
}

/** 转成 MarketList / 弹窗行可消费的 quote 结构。 */
export function miniTickerToMarketQuote(ticker) {
    if (!ticker || !isValidMiniTickerClose(ticker.close)) return null

    const lastPrice = Number(ticker.close)
    const changePct = Number(ticker.pricePct)

    return {
        price: lastPrice,
        lastPrice,
        todaysChangePerc: changePct,
        changePct,
    }
}

export { isValidMiniTickerClose } from './miniTickerUtils'
