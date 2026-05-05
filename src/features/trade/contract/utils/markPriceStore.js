import { useSyncExternalStore } from 'react'

let prices = {}
const listeners = new Set()

export const markPriceStore = {
    setPrice(symbol, price) {
        if (prices[symbol] === price) return
        prices = { ...prices, [symbol]: price }
        listeners.forEach((fn) => fn())
    },

    setPrices(pricesMap) {
        let changed = false
        const next = { ...prices }
        for (const symbol of Object.keys(pricesMap)) {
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
}

export function useMarkPrice(symbol) {
    return useSyncExternalStore(
        markPriceStore.subscribe,
        () => markPriceStore.getSnapshot()[symbol],
    )
}
