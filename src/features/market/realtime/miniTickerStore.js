import { useSyncExternalStore } from 'react'

import {
    hasMiniTickerCloseUpdate,
    isMiniTickerDashPlaceholder,
    isValidMiniTickerClose,
} from './miniTickerUtils'
import { MINI_TICKER_MARKET } from './resolveWsSymbol'

/** @typedef {{
 *   symbol: string,
 *   close: string,
 *   open: string,
 *   high: string,
 *   low: string,
 *   volume: string,
 *   pricePct: string,
 *   time: number,
 *   openStatus?: 1 | 2,
 *   openTime?: number,
 * }} MiniTickerQuote */

/** @typedef {{ spot: Record<string, MiniTickerQuote>, futures: Record<string, MiniTickerQuote> }} MiniTickerStoreSnapshot */

/** @type {MiniTickerStoreSnapshot} */
let quotesByMarket = {
    spot: {},
    futures: {},
}

const listeners = new Set()

function normalizeMarket(market) {
    return market === MINI_TICKER_MARKET.SPOT
        ? MINI_TICKER_MARKET.SPOT
        : MINI_TICKER_MARKET.FUTURES
}

function hasOpeningFields(item) {
    return (
        item?.openStatus === 1 ||
        item?.openStatus === 2 ||
        (item?.openTime != null && item.openTime > 0)
    )
}

function isSameQuote(left, right) {
    if (!left || !right) return left === right
    return (
        left.close === right.close &&
        left.pricePct === right.pricePct &&
        left.openStatus === right.openStatus &&
        left.openTime === right.openTime
    )
}

function mergeQuote(prev, item) {
    if (!prev) return item
    return {
        ...prev,
        ...item,
        // 有效价或 "--" 占位都写入；其它空值保留旧 close
        close: hasMiniTickerCloseUpdate(item.close) ? item.close : prev.close,
        open: item.open !== '' ? item.open : prev.open,
        high: item.high !== '' ? item.high : prev.high,
        low: item.low !== '' ? item.low : prev.low,
        volume: item.volume !== '' ? item.volume : prev.volume,
        // "--" 或非空涨跌幅写入；空串保留旧值
        pricePct: item.pricePct !== '' ? item.pricePct : prev.pricePct,
        openStatus: item.openStatus === 1 || item.openStatus === 2 ? item.openStatus : prev.openStatus,
        openTime: item.openTime != null && item.openTime > 0 ? item.openTime : prev.openTime,
    }
}

function notifyListeners() {
    listeners.forEach((listener) => {
        try {
            listener()
        } catch (_) {}
    })
}

/** 供 useSyncExternalStore 使用的稳定 subscribe 引用 */
export function subscribeMiniTickerStore(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
}

/** 供 useSyncExternalStore 使用的稳定 getSnapshot 引用 */
export function getMiniTickerStoreSnapshot() {
    return quotesByMarket
}

export const miniTickerStore = {
    /**
     * @param {MiniTickerQuote[]} items
     * @param {'spot'|'futures'} [market='futures']
     */
    upsertBatch(items = [], market = MINI_TICKER_MARKET.FUTURES) {
        if (!Array.isArray(items) || items.length === 0) return

        const bucket = normalizeMarket(market)
        let changed = false
        const nextBucket = { ...quotesByMarket[bucket] }

        for (const item of items) {
            if (!item?.symbol) continue

            const hasPrice = isValidMiniTickerClose(item.close)
            const hasDashPrice = isMiniTickerDashPlaceholder(item.close)
            const hasDashPct = isMiniTickerDashPlaceholder(item.pricePct)
            const hasOpening = hasOpeningFields(item)
            // 无有效价 / "--" / 开盘字段：忽略
            if (!hasPrice && !hasDashPrice && !hasDashPct && !hasOpening) continue

            const prev = nextBucket[item.symbol]
            const next = mergeQuote(prev, item)
            if (isSameQuote(prev, next)) continue

            nextBucket[item.symbol] = next
            changed = true
        }

        if (!changed) return
        quotesByMarket = {
            ...quotesByMarket,
            [bucket]: nextBucket,
        }
        notifyListeners()
    },

    /**
     * @param {string} symbol
     * @param {'spot'|'futures'} [market='futures']
     */
    get(symbol, market = MINI_TICKER_MARKET.FUTURES) {
        const key = String(symbol ?? '')
            .trim()
            .toUpperCase()
        if (!key) return null
        const bucket = normalizeMarket(market)
        return quotesByMarket[bucket]?.[key] ?? null
    },

    subscribe: subscribeMiniTickerStore,

    getSnapshot: getMiniTickerStoreSnapshot,

    reset() {
        quotesByMarket = { spot: {}, futures: {} }
        notifyListeners()
    },
}

/**
 * @param {string} symbol
 * @param {'spot'|'futures'} [market='futures']
 */
export function useMiniTicker(symbol, market = MINI_TICKER_MARKET.FUTURES) {
    const normalizedSymbol = String(symbol ?? '')
        .trim()
        .toUpperCase()
    const normalizedMarket = normalizeMarket(market)

    return useSyncExternalStore(subscribeMiniTickerStore, () =>
        normalizedSymbol ? miniTickerStore.get(normalizedSymbol, normalizedMarket) : null,
    )
}
