import { useRef, useSyncExternalStore } from 'react'

import { miniTickerToMarketQuote } from './miniTickerNormalizer'
import { getMiniTickerStoreSnapshot, subscribeMiniTickerStore } from './miniTickerStore'
import { resolveWsSymbol } from './resolveWsSymbol'

const EMPTY_QUOTE_MAP = Object.freeze({})

function isSameMarketQuote(left, right) {
    return (
        left?.lastPrice === right?.lastPrice &&
        left?.changePct === right?.changePct &&
        left?.price === right?.price &&
        left?.todaysChangePerc === right?.todaysChangePerc
    )
}

function isSameQuoteMap(prevMap, nextMap) {
    const prevKeys = Object.keys(prevMap)
    const nextKeys = Object.keys(nextMap)

    if (prevKeys.length !== nextKeys.length) return false

    for (const key of nextKeys) {
        if (!isSameMarketQuote(prevMap[key], nextMap[key])) {
            return false
        }
    }

    return true
}

function buildQuoteMap(list, getItemKey, snapshot) {
    if (!Array.isArray(list) || list.length === 0) return EMPTY_QUOTE_MAP

    let nextMap = null

    for (let index = 0; index < list.length; index += 1) {
        const item = list[index]
        const wsSymbol = resolveWsSymbol(item)
        const ticker = snapshot[wsSymbol]
        const quote = miniTickerToMarketQuote(ticker)
        if (!quote) continue

        if (!nextMap) nextMap = {}
        nextMap[getItemKey(item, index)] = quote
    }

    return nextMap ?? EMPTY_QUOTE_MAP
}

/**
 * 把 miniTicker 全局缓存投影成 MarketList 可用的 quoteMap。
 * @param {Array<any>} list
 * @param {(item: any, index: number) => string} getItemKey
 * @param {boolean} enabled
 */
export function useMiniTickerQuoteMap(list, getItemKey, enabled = true) {
    const listRef = useRef(list)
    const getItemKeyRef = useRef(getItemKey)
    const enabledRef = useRef(enabled)
    const cacheRef = useRef({
        listKey: '',
        quoteMap: EMPTY_QUOTE_MAP,
    })

    listRef.current = list
    getItemKeyRef.current = getItemKey
    enabledRef.current = enabled

    return useSyncExternalStore(subscribeMiniTickerStore, () => {
        const currentList = listRef.current
        const resolveItemKey = getItemKeyRef.current
        const isEnabled = enabledRef.current

        if (!isEnabled || !Array.isArray(currentList) || currentList.length === 0) {
            cacheRef.current = { listKey: '', quoteMap: EMPTY_QUOTE_MAP }
            return EMPTY_QUOTE_MAP
        }

        const listKey = currentList
            .map((item, index) => `${resolveItemKey(item, index)}|${resolveWsSymbol(item)}`)
            .join(',')

        const snapshot = getMiniTickerStoreSnapshot()
        const nextMap = buildQuoteMap(currentList, resolveItemKey, snapshot)
        const cache = cacheRef.current

        if (cache.listKey === listKey && isSameQuoteMap(cache.quoteMap, nextMap)) {
            return cache.quoteMap
        }

        cacheRef.current = {
            listKey,
            quoteMap: nextMap,
        }
        return nextMap
    })
}

/** 合约选择弹窗行 key：symbol:product */
export function getContractPickerItemKey(item) {
    const symbol = String(item?.symbol ?? 'unknown')
    const product = String(item?.product ?? item?.favoriteType ?? item?.type ?? 'unknown')

    return `${symbol}:${product}`
}
