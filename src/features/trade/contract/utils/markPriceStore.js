import { useSyncExternalStore } from 'react'

let prices = {}
const listeners = new Set()
// 仅保留当前页面仍然需要的 symbol，防止全局价格缓存无限增长。
let allowedSymbols = null

function normalizeSymbol(value) {
    return String(value || '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
}

function isAllowedSymbol(symbol) {
    if (allowedSymbols === null) return true
    if (allowedSymbols.size === 0) return false
    return allowedSymbols.has(normalizeSymbol(symbol))
}

export const markPriceStore = {
    setPrice(symbol, price) {
        const key = normalizeSymbol(symbol)
        if (!key || !isAllowedSymbol(key)) return
        if (prices[key] === price) return
        prices = { ...prices, [key]: price }
        listeners.forEach((fn) => fn())
    },

    setPrices(pricesMap) {
        if (!pricesMap || typeof pricesMap !== 'object') return

        let changed = false
        const next = { ...prices }

        for (const symbol of Object.keys(pricesMap)) {
            const key = normalizeSymbol(symbol)
            if (!key || !isAllowedSymbol(key)) continue
            if (next[key] !== pricesMap[symbol]) {
                next[key] = pricesMap[symbol]
                changed = true
            }
        }

        if (!changed) return
        prices = next
        listeners.forEach((fn) => fn())
    },

    subscribe(listener) {
        listeners.add(listener)
        return () => listeners.delete(listener)
    },

    getSnapshot() {
        return prices
    },

    setAllowedSymbols(symbols = []) {
        const nextSet = new Set(
            (symbols || []).filter(Boolean).map((value) => normalizeSymbol(value)),
        )
        allowedSymbols = nextSet.size > 0 ? nextSet : new Set()
        // 白名单变化后立即裁剪历史缓存，避免旧 symbol 常驻内存。
        const nextPrices = {}
        for (const key of Object.keys(prices)) {
            if (allowedSymbols.has(key)) nextPrices[key] = prices[key]
        }
        prices = nextPrices
        listeners.forEach((fn) => fn())
    },

    reset() {
        prices = {}
        allowedSymbols = null
        listeners.forEach((fn) => fn())
    },
}

export function useMarkPrice(symbol) {
    return useSyncExternalStore(
        markPriceStore.subscribe,
        () => markPriceStore.getSnapshot()[normalizeSymbol(symbol)],
    )
}
