import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { useContractOrderBookSnapshot } from '@/features/trade/contract/hooks/useContractOrderBookSnapshot'
import { useContractOrderBookSteps } from '@/features/trade/contract/hooks/useContractOrderBookSteps'
import {
    useTradeMarketRealtime,
    useTradeMarkPricesRealtime,
    useTradeOrderBookRealtime,
} from '@/features/trade/shared/context/TradeRealtimeContext'
import { useContractWsVersion } from '@/features/trade/shared/hooks/useContractWsVersion'
import { aggregateLevels } from '@/features/trade/shared/utils/orderBookAggregate'

const noop = () => {}

const EMPTY = {
    steps: [],
    selectedStep: null,
    setSelectedStep: () => {},
    asks: [],
    bids: [],
    latestPrice: null,
    midPrice: null,
    midPriceSub: null,
    serverAggregated: true,
    isV2: false,
    displayOrderBook: null,
    priceScaleLabel: '--',
    priceScaleEnabled: false,
}

const ORDER_BOOK_STORAGE_MAX_LEVELS = 200

function sortOrderBookLevels(levels) {
    return [...levels].sort((prev, next) => {
        const prevPrice = Number(prev?.[0] || 0)
        const nextPrice = Number(next?.[0] || 0)
        return nextPrice - prevPrice
    })
}

function trimOrderBookLevels(levels, side) {
    if (levels.length <= ORDER_BOOK_STORAGE_MAX_LEVELS) return levels
    return side === 'ask'
        ? levels.slice(Math.max(levels.length - ORDER_BOOK_STORAGE_MAX_LEVELS, 0))
        : levels.slice(0, ORDER_BOOK_STORAGE_MAX_LEVELS)
}

function isValidOrderBookPrice(price) {
    return Number.isFinite(Number(price))
}

function normalizeSnapshotLevels(levels = [], side) {
    const levelMap = new Map()

    levels.forEach((level) => {
        const [price, amount, ...rest] = level || []
        const priceKey = String(price ?? '')
        if (!priceKey || !isValidOrderBookPrice(price) || Number(amount) <= 0) return
        levelMap.set(priceKey, [price, amount, ...rest])
    })

    return trimOrderBookLevels(sortOrderBookLevels(Array.from(levelMap.values())), side)
}

function applyOrderBookPatch(currentLevels = [], patchLevels = [], side) {
    const levelMap = new Map()

    currentLevels.forEach((level) => {
        const [price, amount, ...rest] = level || []
        const priceKey = String(price ?? '')
        if (!priceKey || !isValidOrderBookPrice(price) || Number(amount) <= 0) return
        levelMap.set(priceKey, [price, amount, ...rest])
    })

    patchLevels.forEach((level) => {
        const [price, amount, ...rest] = level || []
        const priceKey = String(price ?? '')
        if (!priceKey || !isValidOrderBookPrice(price)) return

        if (Number(amount) <= 0) {
            levelMap.delete(priceKey)
            return
        }

        levelMap.set(priceKey, [price, amount, ...rest])
    })

    return trimOrderBookLevels(sortOrderBookLevels(Array.from(levelMap.values())), side)
}

function normalizeRealtimePatch(orderBook) {
    if (!orderBook) return null

    return {
        ...orderBook,
        asks: orderBook.asks ?? [],
        bids: orderBook.bids ?? [],
        midPrice: orderBook.midPrice ?? null,
        midPriceSub: orderBook.midPriceSub ?? orderBook.midPrice ?? null,
        lastUpdateIdStart: Number(orderBook.lastUpdateIdStart ?? NaN),
        lastUpdateIdEnd: Number(orderBook.lastUpdateIdEnd ?? NaN),
    }
}

function normalizeSnapshotOrderBook(snapshotOrderBook) {
    if (!snapshotOrderBook) return null

    return {
        ...snapshotOrderBook,
        asks: normalizeSnapshotLevels(snapshotOrderBook.asks ?? [], 'ask'),
        bids: normalizeSnapshotLevels(snapshotOrderBook.bids ?? [], 'bid'),
        midPrice: snapshotOrderBook.midPrice ?? null,
        midPriceSub: snapshotOrderBook.midPriceSub ?? snapshotOrderBook.midPrice ?? null,
        lastUpdateIdStart: Number(snapshotOrderBook.lastUpdateIdStart ?? NaN),
        lastUpdateIdEnd: Number(snapshotOrderBook.lastUpdateIdEnd ?? NaN),
    }
}

function hasValidUpdateId(value) {
    return Number.isFinite(value) && value >= 0
}

// 盘口中间价：大字最新价、小字标记价。灰价只使用实时标记价 WS。
function resolveMarkPriceFromMap(markPricesMap, symbols = []) {
    if (!markPricesMap || typeof markPricesMap !== 'object') return null

    for (const symbol of symbols) {
        if (!symbol) continue
        if (Object.prototype.hasOwnProperty.call(markPricesMap, symbol)) {
            const value = markPricesMap[symbol]
            if (value !== undefined && value !== null && value !== '') return value
        }
    }

    const normalizedSymbols = symbols
        .filter(Boolean)
        .map((value) =>
            String(value)
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, ''),
        )
        .filter(Boolean)
    if (!normalizedSymbols.length) return null

    const entry = Object.entries(markPricesMap).find(([key, value]) => {
        if (value === undefined || value === null || value === '') return false
        const normalizedKey = String(key)
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '')
        return normalizedSymbols.includes(normalizedKey)
    })

    return entry?.[1] ?? null
}

function resolveContractMidPrices(book, market, markPricesMap, symbol) {
    if (!book) return book
    const markPrice =
        resolveMarkPriceFromMap(markPricesMap, [symbol, book.symbol, market?.symbol]) ??
        book.midPriceSub ??
        null
    const lastPrice = market?.latestPrice ?? book.midPrice ?? null
    return {
        ...book,
        midPrice: lastPrice,
        midPriceSub: markPrice,
    }
}

function getPatchApplyAction(currentEndId, nextStartId, nextEndId) {
    if (!hasValidUpdateId(currentEndId)) return 'apply'
    if (!hasValidUpdateId(nextStartId) || !hasValidUpdateId(nextEndId)) return 'resync'
    if (nextEndId <= currentEndId) return 'skip'
    if (nextStartId > currentEndId + 1) return 'resync'
    return 'apply'
}

function mergeOrderBookPatch(currentOrderBook, patchOrderBook) {
    return {
        ...currentOrderBook,
        ...patchOrderBook,
        asks: applyOrderBookPatch(currentOrderBook.asks ?? [], patchOrderBook.asks ?? [], 'ask'),
        bids: applyOrderBookPatch(currentOrderBook.bids ?? [], patchOrderBook.bids ?? [], 'bid'),
        midPrice: patchOrderBook.midPrice ?? currentOrderBook.midPrice ?? null,
        midPriceSub:
            patchOrderBook.midPriceSub ??
            patchOrderBook.midPrice ??
            currentOrderBook.midPriceSub ??
            currentOrderBook.midPrice ??
            null,
        lastUpdateIdStart:
            currentOrderBook.lastUpdateIdStart ?? patchOrderBook.lastUpdateIdStart ?? null,
        lastUpdateIdEnd: patchOrderBook.lastUpdateIdEnd ?? currentOrderBook.lastUpdateIdEnd ?? null,
    }
}

function replayBufferedPatches(snapshotOrderBook, bufferedPatches = []) {
    if (!snapshotOrderBook) return { orderBook: null, shouldResync: false }

    const snapshotEndId = snapshotOrderBook.lastUpdateIdEnd
    if (!hasValidUpdateId(snapshotEndId)) {
        return { orderBook: snapshotOrderBook, shouldResync: false }
    }

    const replayQueue = bufferedPatches
        .filter((patch) => {
            const patchEndId = Number(patch?.lastUpdateIdEnd ?? NaN)
            return hasValidUpdateId(patchEndId) && patchEndId > snapshotEndId
        })
        .sort(
            (prev, next) =>
                Number(prev?.lastUpdateIdEnd ?? NaN) - Number(next?.lastUpdateIdEnd ?? NaN),
        )

    if (!replayQueue.length) {
        return { orderBook: snapshotOrderBook, shouldResync: false }
    }

    let replayedOrderBook = snapshotOrderBook

    for (const patchOrderBook of replayQueue) {
        const currentEndId = Number(replayedOrderBook.lastUpdateIdEnd ?? NaN)
        const nextStartId = Number(patchOrderBook?.lastUpdateIdStart ?? NaN)
        const nextEndId = Number(patchOrderBook?.lastUpdateIdEnd ?? NaN)
        const action = getPatchApplyAction(currentEndId, nextStartId, nextEndId)

        if (action === 'skip') continue
        if (action === 'resync') {
            return { orderBook: snapshotOrderBook, shouldResync: true }
        }

        replayedOrderBook = mergeOrderBookPatch(replayedOrderBook, patchOrderBook)
    }

    return { orderBook: replayedOrderBook, shouldResync: false }
}

/**
 * 合约订单簿（RWA / 币币）：HTTP 快照 + WS 增量合并。
 * - v2 白名单：futures REST + contractV2SocketGateway @order_book_update
 * - v1：co REST + tradeSocketGateway @depth@stock / @depth@spot
 * v1 快照按 step 拉取，展示层只做价格格式化。
 * v2 WS 推送全精度原始价位，展示前按步长客户端聚合并求和数量（与 MSX 现货一致）。
 */
export function useMergedContractOrderBook({ symbol, contractType } = {}) {
    const isFocused = useIsFocused()
    const mergedOrderBookRef = useRef(null)
    const bufferedRealtimePatchesRef = useRef([])
    const isResyncingRef = useRef(false)
    const allowOptimisticPatchDuringResyncRef = useRef(false)
    const wasConnectedRef = useRef(false)
    const hasConnectedOnceRef = useRef(false)
    const realtime = useTradeOrderBookRealtime() || {}
    const { market } = useTradeMarketRealtime() || {}
    const { markPricesMap } = useTradeMarkPricesRealtime() || {}
    const orderBook = realtime.orderBook
    const isConnected = realtime.isConnected
    const setOrderBookStepFilter = realtime.setOrderBookStepFilter || noop
    const markPrice = market?.markPrice
    const { isV2 } = useContractWsVersion(symbol)
    const { steps: orderBookSteps } = useContractOrderBookSteps({ symbol, contractType, isV2 })
    const [orderBookPriceStep, setOrderBookPriceStep] = useState(null)
    const [mergedOrderBook, setMergedOrderBook] = useState(null)

    useEffect(() => {
        if (!orderBookSteps.length) {
            setOrderBookPriceStep(null)
            return
        }

        setOrderBookPriceStep((prev) =>
            prev && orderBookSteps.includes(prev) ? prev : orderBookSteps[0],
        )
    }, [orderBookSteps])

    useEffect(() => {
        if (!symbol || !isFocused) return undefined
        setOrderBookStepFilter(orderBookPriceStep)
        return undefined
    }, [orderBookPriceStep, setOrderBookStepFilter, symbol, isFocused])

    const appliedSnapshotAtRef = useRef(0)

    useEffect(() => {
        mergedOrderBookRef.current = null
        bufferedRealtimePatchesRef.current = []
        isResyncingRef.current = false
        allowOptimisticPatchDuringResyncRef.current = false
        appliedSnapshotAtRef.current = 0
        setMergedOrderBook(null)
    }, [symbol, contractType])

    // 换步进：丢掉旧基线与缓冲，但保留当前画面直到新快照到达
    useEffect(() => {
        mergedOrderBookRef.current = null
        bufferedRealtimePatchesRef.current = []
        isResyncingRef.current = false
        allowOptimisticPatchDuringResyncRef.current = false
    }, [orderBookPriceStep])

    const {
        orderBook: snapshotOrderBook,
        lastUpdatedAt: snapshotLastUpdatedAt,
        refetch: refetchSnapshot,
    } = useContractOrderBookSnapshot({
        symbol,
        contractType,
        step: orderBookPriceStep,
        isV2,
    })

    const appendBufferedPatch = useCallback((patchOrderBook) => {
        if (!patchOrderBook) return

        const queue = bufferedRealtimePatchesRef.current
        const lastPatch = queue[queue.length - 1]
        if (
            lastPatch?.lastUpdateIdStart === patchOrderBook.lastUpdateIdStart &&
            lastPatch?.lastUpdateIdEnd === patchOrderBook.lastUpdateIdEnd
        ) {
            return
        }

        queue.push(patchOrderBook)
    }, [])

    const requestSnapshotResync = useCallback(
        (seedPatch, { preserveVisibleOrderBook = false, allowOptimisticPatch = false } = {}) => {
            if (!preserveVisibleOrderBook) {
                mergedOrderBookRef.current = null
            }

            allowOptimisticPatchDuringResyncRef.current =
                allowOptimisticPatch && Boolean(mergedOrderBookRef.current)

            if (seedPatch) {
                appendBufferedPatch(seedPatch)
            }

            if (isResyncingRef.current) return

            isResyncingRef.current = true
            refetchSnapshot()
        },
        [appendBufferedPatch, refetchSnapshot],
    )

    useEffect(() => {
        if (!symbol || !orderBookPriceStep || !snapshotOrderBook) return
        if (!snapshotLastUpdatedAt || snapshotLastUpdatedAt === appliedSnapshotAtRef.current) return

        const hasLevels =
            (snapshotOrderBook.asks?.length || 0) > 0 || (snapshotOrderBook.bids?.length || 0) > 0
        if (!hasLevels) return

        const normalizedSnapshotOrderBook = normalizeSnapshotOrderBook(snapshotOrderBook)
        const { orderBook: nextOrderBook, shouldResync } = replayBufferedPatches(
            normalizedSnapshotOrderBook,
            bufferedRealtimePatchesRef.current,
        )

        bufferedRealtimePatchesRef.current = []
        mergedOrderBookRef.current = nextOrderBook
        isResyncingRef.current = false
        allowOptimisticPatchDuringResyncRef.current = false
        appliedSnapshotAtRef.current = snapshotLastUpdatedAt
        setMergedOrderBook(nextOrderBook)

        if (shouldResync) {
            requestSnapshotResync()
        }
    }, [
        orderBookPriceStep,
        requestSnapshotResync,
        snapshotLastUpdatedAt,
        snapshotOrderBook,
        symbol,
    ])

    useEffect(() => {
        if (!symbol) return

        const wasConnected = wasConnectedRef.current
        wasConnectedRef.current = isConnected

        if (!orderBookPriceStep) return

        if (!isConnected) {
            if (wasConnected) {
                bufferedRealtimePatchesRef.current = []
                isResyncingRef.current = false
                allowOptimisticPatchDuringResyncRef.current = false
            }
            return
        }

        if (wasConnected) return

        if (!hasConnectedOnceRef.current) {
            hasConnectedOnceRef.current = true
            return
        }

        requestSnapshotResync(undefined, {
            preserveVisibleOrderBook: true,
            allowOptimisticPatch: false,
        })
    }, [isConnected, orderBookPriceStep, requestSnapshotResync, symbol])

    useEffect(() => {
        if (!symbol || !orderBookPriceStep || !orderBook) return

        const nextPatchOrderBook = normalizeRealtimePatch(orderBook)
        if (!nextPatchOrderBook) return

        const patchStep = nextPatchOrderBook.step != null ? String(nextPatchOrderBook.step) : null
        if (patchStep && patchStep !== String(orderBookPriceStep)) return

        if (isResyncingRef.current) {
            appendBufferedPatch(nextPatchOrderBook)

            if (!allowOptimisticPatchDuringResyncRef.current || !mergedOrderBookRef.current) {
                return
            }
        }

        if (!mergedOrderBookRef.current) {
            appendBufferedPatch(nextPatchOrderBook)
            return
        }

        const currentOrderBook = mergedOrderBookRef.current
        const currentEndId = Number(currentOrderBook.lastUpdateIdEnd ?? NaN)
        const nextStartId = Number(nextPatchOrderBook.lastUpdateIdStart ?? NaN)
        const nextEndId = Number(nextPatchOrderBook.lastUpdateIdEnd ?? NaN)
        const action = getPatchApplyAction(currentEndId, nextStartId, nextEndId)

        if (action === 'skip') return
        if (action === 'resync') {
            requestSnapshotResync(nextPatchOrderBook)
            return
        }

        const nextOrderBook = mergeOrderBookPatch(currentOrderBook, nextPatchOrderBook)
        mergedOrderBookRef.current = nextOrderBook
        setMergedOrderBook(nextOrderBook)
    }, [orderBook, orderBookPriceStep, requestSnapshotResync, symbol])

    const stepDecimals = useMemo(() => {
        if (!orderBookPriceStep) return null
        const str = String(orderBookPriceStep)
        const dot = str.indexOf('.')
        return dot === -1 ? 0 : str.length - dot - 1
    }, [orderBookPriceStep])

    const displayOrderBook = useMemo(() => {
        if (!mergedOrderBook) return mergedOrderBook
        if (!orderBookPriceStep) {
            return resolveContractMidPrices(mergedOrderBook, market, markPricesMap, symbol)
        }

        // v2 WS 推送全精度原始价位，展示前需按步长聚合并求和数量（与 MSX 现货一致）。
        if (isV2) {
            const asks = aggregateLevels(mergedOrderBook.asks ?? [], orderBookPriceStep, 'ask')
            const bids = aggregateLevels(mergedOrderBook.bids ?? [], orderBookPriceStep, 'bid')
            return resolveContractMidPrices(
                {
                    ...mergedOrderBook,
                    asks,
                    bids,
                },
                market,
                markPricesMap,
                symbol,
            )
        }

        if (stepDecimals == null) {
            return resolveContractMidPrices(mergedOrderBook, market, markPricesMap, symbol)
        }
        const fmt = (price) => {
            const num = Number(price)
            // Number(undefined/非法值).toFixed() 会得到 "NaN"，直接落到盘口价格上
            if (!Number.isFinite(num)) return null
            return num.toFixed(stepDecimals)
        }
        const formatLevel = ([price, amount, ...rest]) => {
            const formattedPrice = fmt(price)
            if (formattedPrice == null) return null
            return [formattedPrice, amount, ...rest]
        }
        const asks = (mergedOrderBook.asks ?? []).map(formatLevel).filter(Boolean)
        const bids = (mergedOrderBook.bids ?? []).map(formatLevel).filter(Boolean)
        return resolveContractMidPrices(
            {
                ...mergedOrderBook,
                asks,
                bids,
            },
            market,
            markPricesMap,
            symbol,
        )
    }, [
        mergedOrderBook,
        stepDecimals,
        isV2,
        orderBookPriceStep,
        market?.markPrice,
        market?.latestPrice,
        markPricesMap,
        symbol,
    ])

    if (!symbol) {
        return EMPTY
    }

    return {
        steps: orderBookSteps,
        selectedStep: orderBookPriceStep,
        setSelectedStep: setOrderBookPriceStep,
        asks: displayOrderBook?.asks ?? [],
        bids: displayOrderBook?.bids ?? [],
        latestPrice: displayOrderBook?.midPrice ?? null,
        midPrice: displayOrderBook?.midPrice ?? null,
        midPriceSub: displayOrderBook?.midPriceSub ?? null,
        serverAggregated: true,
        isV2,
        displayOrderBook,
        priceScaleLabel: orderBookPriceStep ?? orderBookSteps[0] ?? '--',
        priceScaleEnabled: orderBookSteps.length > 0,
    }
}
