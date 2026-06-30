import { useSyncExternalStore } from 'react'

import { isValidMiniTickerClose } from './miniTickerUtils'

/** @typedef {{
 *   symbol: string,
 *   close: string,
 *   open: string,
 *   high: string,
 *   low: string,
 *   volume: string,
 *   pricePct: string,
 *   time: number,
 * }} MiniTickerQuote */

let quotesBySymbol = {}
const listeners = new Set()

function isSameQuote(left, right) {
    if (!left || !right) return left === right
    return left.close === right.close && left.pricePct === right.pricePct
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
    return quotesBySymbol
}

export const miniTickerStore = {
    upsertBatch(items = []) {
        if (!Array.isArray(items) || items.length === 0) return

        let changed = false
        const next = { ...quotesBySymbol }

        for (const item of items) {
            if (!item?.symbol || !isValidMiniTickerClose(item.close)) continue

            const prev = next[item.symbol]
            if (isSameQuote(prev, item)) continue

            next[item.symbol] = item
            changed = true
        }

        if (!changed) return
        quotesBySymbol = next
        notifyListeners()
    },

    get(symbol) {
        const key = String(symbol ?? '').trim().toUpperCase()
        return key ? quotesBySymbol[key] ?? null : null
    },

    subscribe: subscribeMiniTickerStore,

    getSnapshot: getMiniTickerStoreSnapshot,

    reset() {
        quotesBySymbol = {}
        notifyListeners()
    },
}

export function useMiniTicker(symbol) {
    const normalizedSymbol = String(symbol ?? '').trim().toUpperCase()

    return useSyncExternalStore(
        subscribeMiniTickerStore,
        () => (normalizedSymbol ? miniTickerStore.get(normalizedSymbol) : null),
    )
}
