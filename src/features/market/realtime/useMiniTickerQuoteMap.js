import { useRef, useSyncExternalStore } from 'react'

import { miniTickerToMarketQuote } from './miniTickerNormalizer'
import { getMiniTickerStoreSnapshot, subscribeMiniTickerStore } from './miniTickerStore'
import { resolveMiniTickerMarket, resolveWsSymbol } from './resolveWsSymbol'

const EMPTY_QUOTE_MAP = Object.freeze({})

function isSameMarketQuote(left, right) {
    const leftOpen = left?.open_status ?? left?.openStatus
    const rightOpen = right?.open_status ?? right?.openStatus
    const leftOpenTime = left?.open_time ?? left?.openTime
    const rightOpenTime = right?.open_time ?? right?.openTime
    return (
        left?.lastPrice === right?.lastPrice &&
        left?.changePct === right?.changePct &&
        left?.price === right?.price &&
        left?.todaysChangePerc === right?.todaysChangePerc &&
        leftOpen === rightOpen &&
        leftOpenTime === rightOpenTime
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

/** 直接从 store 快照取开盘签名，避免仅价格相同却漏掉 openStatus 变更 */
function getOpeningSignature(list, getItemKey, snapshot, categoryHint) {
    if (!Array.isArray(list) || list.length === 0) return ''
    let signature = ''
    for (let index = 0; index < list.length; index += 1) {
        const item = list[index]
        const market = resolveMiniTickerMarket(item, categoryHint)
        const wsSymbol = resolveWsSymbol(item, categoryHint)
        const ticker = snapshot?.[market]?.[wsSymbol]
        signature += `${getItemKey(item, index)}:${ticker?.openStatus ?? ''}:${ticker?.openTime ?? ''};`
    }
    return signature
}

function buildQuoteMap(list, getItemKey, snapshot, categoryHint) {
    if (!Array.isArray(list) || list.length === 0) return EMPTY_QUOTE_MAP

    let nextMap = null

    for (let index = 0; index < list.length; index += 1) {
        const item = list[index]
        const market = resolveMiniTickerMarket(item, categoryHint)
        const wsSymbol = resolveWsSymbol(item, categoryHint)
        const ticker = snapshot?.[market]?.[wsSymbol]
        const quote = miniTickerToMarketQuote(ticker)
        if (!quote) continue

        if (!nextMap) nextMap = {}
        nextMap[getItemKey(item, index)] = quote
    }

    return nextMap ?? EMPTY_QUOTE_MAP
}

/**
 * 把 miniTicker 分仓缓存投影成 MarketList 可用的 quoteMap。
 * 分仓见 resolveMiniTickerMarket（接口 crypto → futures；crypto_spot / RWA 现货 → spot）。
 *
 * @param {Array<any>} list
 * @param {(item: any, index: number) => string} getItemKey
 * @param {boolean} [enabled=true]
 * @param {string} [categoryHint] - 当前分类，如 crypto / crypto_futures / all
 */
export function useMiniTickerQuoteMap(list, getItemKey, enabled = true, categoryHint = '') {
    const listRef = useRef(list)
    const getItemKeyRef = useRef(getItemKey)
    const enabledRef = useRef(enabled)
    const categoryHintRef = useRef(categoryHint)
    const cacheRef = useRef({
        listKey: '',
        openingSig: '',
        quoteMap: EMPTY_QUOTE_MAP,
    })

    listRef.current = list
    getItemKeyRef.current = getItemKey
    enabledRef.current = enabled
    categoryHintRef.current = categoryHint

    return useSyncExternalStore(subscribeMiniTickerStore, () => {
        const currentList = listRef.current
        const resolveItemKey = getItemKeyRef.current
        const isEnabled = enabledRef.current
        const currentCategoryHint = categoryHintRef.current

        if (!isEnabled || !Array.isArray(currentList) || currentList.length === 0) {
            cacheRef.current = { listKey: '', openingSig: '', quoteMap: EMPTY_QUOTE_MAP }
            return EMPTY_QUOTE_MAP
        }

        const listKey = currentList
            .map((item, index) => {
                const market = resolveMiniTickerMarket(item, currentCategoryHint)
                return `${resolveItemKey(item, index)}|${market}|${resolveWsSymbol(item, currentCategoryHint)}`
            })
            .join(',')

        const snapshot = getMiniTickerStoreSnapshot()
        const openingSig = getOpeningSignature(
            currentList,
            resolveItemKey,
            snapshot,
            currentCategoryHint,
        )
        const nextMap = buildQuoteMap(currentList, resolveItemKey, snapshot, currentCategoryHint)
        const cache = cacheRef.current

        if (
            cache.listKey === listKey &&
            cache.openingSig === openingSig &&
            isSameQuoteMap(cache.quoteMap, nextMap)
        ) {
            return cache.quoteMap
        }

        cacheRef.current = {
            listKey,
            openingSig,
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
