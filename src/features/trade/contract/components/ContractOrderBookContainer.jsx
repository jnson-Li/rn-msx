import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'

import ContractOrderBook from '@/features/trade/contract/components/ContractOrderBook'
import ContractOrderBookStepSheet from '@/features/trade/contract/components/ContractOrderBookStepSheet'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import { useContractOrderBookSnapshot } from '@/features/trade/contract/hooks/useContractOrderBookSnapshot'
import { useContractOrderBookSteps } from '@/features/trade/contract/hooks/useContractOrderBookSteps'
import { useContractWsVersion } from '@/features/trade/shared/hooks/useContractWsVersion'
import { useTradeOrderBookRealtime } from '@/features/trade/shared/context/TradeRealtimeContext'
import { aggregateLevels } from '@/features/trade/shared/utils/orderBookAggregate'
import { useTradeMarketRealtime } from '@/features/trade/shared/context/TradeRealtimeContext'

// 内部合并时多保留一些档位，避免只留 UI 可见 30 档后，长时间运行越来越不准。
const ORDER_BOOK_STORAGE_MAX_LEVELS = 200

// 先按价格倒序排序，后面再根据买卖盘分别裁剪显示档位。
function sortOrderBookLevels(levels) {
    return [...levels].sort((prev, next) => {
        const prevPrice = Number(prev?.[0] || 0)
        const nextPrice = Number(next?.[0] || 0)
        return nextPrice - prevPrice
    })
}

// 按买卖盘各自保留可显示的最大档位数。
function trimOrderBookLevels(levels, side) {
    if (levels.length <= ORDER_BOOK_STORAGE_MAX_LEVELS) return levels
    return side === 'ask'
        ? levels.slice(Math.max(levels.length - ORDER_BOOK_STORAGE_MAX_LEVELS, 0))
        : levels.slice(0, ORDER_BOOK_STORAGE_MAX_LEVELS)
}

function isValidOrderBookPrice(price) {
    return Number.isFinite(Number(price))
}

// 把快照整理成去重后的完整订单簿基础数据。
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

// 把一条 WS 增量更新合并到当前完整订单簿里。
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

// 统一实时推送的数据结构，方便容器层做合并。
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

// 统一快照数据结构，让它和实时增量走同一套合并逻辑。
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

// 先校验 updateId 是否有效，再做连续性判断。
function hasValidUpdateId(value) {
    return Number.isFinite(value) && value >= 0
}

function getPatchApplyAction(currentEndId, nextStartId, nextEndId) {
    if (!hasValidUpdateId(currentEndId)) return 'apply'
    if (!hasValidUpdateId(nextStartId) || !hasValidUpdateId(nextEndId)) return 'resync'
    if (nextEndId <= currentEndId) return 'skip'
    if (nextStartId > currentEndId + 1) return 'resync'
    return 'apply'
}

// 把一份标准化后的增量数据合并到当前订单簿对象中。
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

// 把快照前缓存下来的 WS 增量重放到最新快照上。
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

    // 先按 updateId 顺序重放，确保“快照 -> 增量”始终沿着时间线前进。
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

// 统一管理订单簿完整生命周期：步距、快照、重放、重同步和展示数据。
function ContractOrderBookContainer({
    height,
    symbol,
    contractType,
    amountSymbolUnit = 'USDT',
    pricePrecision = 2,
}) {
    const orderBookStepSheetRef = useRef(null)
    const mergedOrderBookRef = useRef(null)
    const bufferedRealtimePatchesRef = useRef([])
    const isResyncingRef = useRef(false)
    const allowOptimisticPatchDuringResyncRef = useRef(false)
    const wasConnectedRef = useRef(false)
    const hasConnectedOnceRef = useRef(false)
    const { orderBook, isConnected, setOrderBookStepFilter } = useTradeOrderBookRealtime()
    const { market } = useTradeMarketRealtime()
    // 命中合约 WS v2 白名单时，档位/快照走 v2 接口
    const { isV2 } = useContractWsVersion(symbol)
    const { steps: orderBookSteps } = useContractOrderBookSteps({ symbol, contractType, isV2 })
    const [orderBookPriceStep, setOrderBookPriceStep] = useState(null)
    const [mergedOrderBook, setMergedOrderBook] = useState(null)
    const {
        animatedStyle: orderBookArrowAnimatedStyle,
        openArrow: openOrderBookArrow,
        syncArrow: syncOrderBookArrow,
    } = useBottomSheetArrowAnimation()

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
        setOrderBookStepFilter(orderBookPriceStep)
    }, [orderBookPriceStep, setOrderBookStepFilter])

    useEffect(() => {
        mergedOrderBookRef.current = null
        bufferedRealtimePatchesRef.current = []
        isResyncingRef.current = false
        allowOptimisticPatchDuringResyncRef.current = false
        setMergedOrderBook(null)
    }, [symbol, contractType, orderBookPriceStep])

    const orderBookPriceScaleLabel = orderBookPriceStep ?? orderBookSteps[0] ?? '--'
    const orderBookPriceScaleEnabled = orderBookSteps.length > 0

    const { orderBook: snapshotOrderBook, refetch: refetchSnapshot } = useContractOrderBookSnapshot(
        {
            symbol,
            contractType,
            step: orderBookPriceStep,
            isV2,
        },
    )

    // 发现断档或 updateId 异常后，触发一次新的快照同步。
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

            // 把触发重同步的这条 patch 先留下，等新快照回来后再一起重放。
            if (seedPatch) {
                appendBufferedPatch(seedPatch)
            }

            // 同一时刻只允许一个快照请求在飞，后续 patch 继续先进缓冲区。
            if (isResyncingRef.current) return

            // 重同步期间先缓存新的增量，等快照回来后再统一重放。
            isResyncingRef.current = true
            refetchSnapshot()
        },
        [appendBufferedPatch, refetchSnapshot],
    )

    useEffect(() => {
        if (!orderBookPriceStep || !snapshotOrderBook) return

        const normalizedSnapshotOrderBook = normalizeSnapshotOrderBook(snapshotOrderBook)
        const { orderBook: nextOrderBook, shouldResync } = replayBufferedPatches(
            normalizedSnapshotOrderBook,
            bufferedRealtimePatchesRef.current,
        )

        bufferedRealtimePatchesRef.current = []
        mergedOrderBookRef.current = nextOrderBook
        isResyncingRef.current = false
        allowOptimisticPatchDuringResyncRef.current = false
        setMergedOrderBook(nextOrderBook)

        if (shouldResync) {
            requestSnapshotResync()
        }
    }, [orderBookPriceStep, requestSnapshotResync, snapshotOrderBook])

    useEffect(() => {
        const wasConnected = wasConnectedRef.current
        wasConnectedRef.current = isConnected

        if (!orderBookPriceStep) return

        if (!isConnected) {
            if (wasConnected) {
                // 断线时先保留上一帧盘口给 UI 顶住，重连后尽快在旧基线上接增量。
                bufferedRealtimePatchesRef.current = []
                isResyncingRef.current = false
                allowOptimisticPatchDuringResyncRef.current = false
            }
            return
        }

        if (wasConnected) return

        if (!hasConnectedOnceRef.current) {
            // 首次进入页面靠初始快照即可，不额外再触发一次重同步。
            hasConnectedOnceRef.current = true
            return
        }

        // 重连时先沿用旧盘口做乐观展示，同时后台拉快照做静默校准。
        requestSnapshotResync(undefined, {
            preserveVisibleOrderBook: true,
            allowOptimisticPatch: false,
        })
    }, [isConnected, orderBookPriceStep, requestSnapshotResync])

    useEffect(() => {
        if (!orderBookPriceStep || !orderBook) return

        const nextPatchOrderBook = normalizeRealtimePatch(orderBook)
        if (!nextPatchOrderBook) return

        const patchStep = nextPatchOrderBook.step != null ? String(nextPatchOrderBook.step) : null
        if (patchStep && patchStep !== String(orderBookPriceStep)) return

        if (isResyncingRef.current) {
            // 重同步期间不丢新增量，先缓存；如果能接上旧基线，再乐观推到 UI。
            appendBufferedPatch(nextPatchOrderBook)

            if (!allowOptimisticPatchDuringResyncRef.current || !mergedOrderBookRef.current) {
                return
            }
        }

        // 第一份可用快照回来前，先把增量消息缓存起来。
        if (!mergedOrderBookRef.current) {
            appendBufferedPatch(nextPatchOrderBook)
            return
        }

        const currentOrderBook = mergedOrderBookRef.current
        const currentEndId = Number(currentOrderBook.lastUpdateIdEnd ?? NaN)
        const nextStartId = Number(nextPatchOrderBook.lastUpdateIdStart ?? NaN)
        const nextEndId = Number(nextPatchOrderBook.lastUpdateIdEnd ?? NaN)
        const action = getPatchApplyAction(currentEndId, nextStartId, nextEndId)

        // 如果 updateId 不连续，就回退到“快照 + 重放”流程重建订单簿。
        if (action === 'skip') return
        if (action === 'resync') {
            requestSnapshotResync(nextPatchOrderBook)
            return
        }

        const nextOrderBook = mergeOrderBookPatch(currentOrderBook, nextPatchOrderBook)
        mergedOrderBookRef.current = nextOrderBook
        setMergedOrderBook(nextOrderBook)
    }, [orderBook, orderBookPriceStep, requestSnapshotResync])

    // 按当前步距精度格式化价格，供最终渲染使用。
    const stepDecimals = useMemo(() => {
        if (!orderBookPriceStep) return null
        const str = String(orderBookPriceStep)
        const dot = str.indexOf('.')
        return dot === -1 ? 0 : str.length - dot - 1
    }, [orderBookPriceStep])

    // 组装最终传给展示组件的订单簿数据。
    const displayOrderBook = useMemo(() => {
        if (!mergedOrderBook || !orderBookPriceStep) return mergedOrderBook

        // v2 WS 推送全精度原始价位，展示前需按步长聚合并求和数量（与 MSX 现货一致）。
        if (isV2) {
            const asks = aggregateLevels(mergedOrderBook.asks ?? [], orderBookPriceStep, 'ask')
            const bids = aggregateLevels(mergedOrderBook.bids ?? [], orderBookPriceStep, 'bid')
            const lowestAskPrice = asks.length ? asks[asks.length - 1][0] : null
            return {
                ...mergedOrderBook,
                midPriceSub: market?.markPrice,
                midPrice: lowestAskPrice ?? mergedOrderBook.midPriceSub ?? null,
                asks,
                bids,
            }
        }

        if (stepDecimals == null) return mergedOrderBook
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
        return {
            ...mergedOrderBook,
            asks,
            bids,
        }
    }, [mergedOrderBook, stepDecimals, isV2, orderBookPriceStep, market?.markPrice])

    return (
        <>
            <ContractOrderBook
                height={height}
                {...(displayOrderBook ?? {})}
                amountSymbolUnit={amountSymbolUnit}
                pricePrecision={pricePrecision}
                priceScaleLabel={orderBookPriceScaleLabel}
                priceScaleEnabled={orderBookPriceScaleEnabled}
                priceScaleArrowAnimatedStyle={orderBookArrowAnimatedStyle}
                onPriceScalePress={
                    orderBookPriceScaleEnabled
                        ? () => {
                              openOrderBookArrow()
                              orderBookStepSheetRef.current?.open()
                          }
                        : undefined
                }
            />
            <ContractOrderBookStepSheet
                ref={orderBookStepSheetRef}
                steps={orderBookSteps}
                selectedStep={orderBookPriceStep}
                onSelect={setOrderBookPriceStep}
                onOpenChange={syncOrderBookArrow}
            />
        </>
    )
}

export default memo(ContractOrderBookContainer)
