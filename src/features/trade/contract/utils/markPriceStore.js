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

    const target = normalizeSymbol(symbol)
    if (!target) return false

    for (const item of allowedSymbols) {
        const next = normalizeSymbol(item)
        if (!next) continue
        if (target === next || target.includes(next) || next.includes(target)) {
            return true
        }
    }

    return false
}

export const markPriceStore = {
    setPrice(symbol, price) {
        if (!isAllowedSymbol(symbol)) return
        if (prices[symbol] === price) return
        prices = { ...prices, [symbol]: price }
        listeners.forEach((fn) => fn())
    },

    setPrices(pricesMap) {
        if (!pricesMap || typeof pricesMap !== 'object') return

        let changed = false
        const next = { ...prices }

        for (const symbol of Object.keys(pricesMap)) {
            if (!isAllowedSymbol(symbol)) continue
            if (next[symbol] !== pricesMap[symbol]) {
                next[symbol] = pricesMap[symbol]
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
        const nextSet = new Set((symbols || []).filter(Boolean))
        allowedSymbols = nextSet.size > 0 ? nextSet : new Set()
        // 白名单变化后立即裁剪历史缓存，避免旧 symbol 常驻内存。
        const nextPrices = {}
        for (const key of Object.keys(prices)) {
            if (isAllowedSymbol(key)) nextPrices[key] = prices[key]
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
        () => markPriceStore.getSnapshot()[symbol],
    )
}
