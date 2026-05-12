import React, { memo, useEffect, useMemo, useRef, useState } from 'react'

import ContractOrderBook from '@/features/trade/contract/components/ContractOrderBook'
import ContractOrderBookStepSheet from '@/features/trade/contract/components/ContractOrderBookStepSheet'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import { useContractOrderBookSnapshot } from '@/features/trade/contract/hooks/useContractOrderBookSnapshot'
import { useContractOrderBookSteps } from '@/features/trade/contract/hooks/useContractOrderBookSteps'
import { useTradeOrderBookRealtime } from '@/features/trade/shared/context/TradeRealtimeContext'

const ORDER_BOOK_MAX_LEVELS = 30

function sortOrderBookLevels(levels, side) {
    return [...levels].sort((prev, next) => {
        const prevPrice = Number(prev?.[0] || 0)
        const nextPrice = Number(next?.[0] || 0)
        return nextPrice - prevPrice
    })
}

function trimOrderBookLevels(levels, side) {
    if (levels.length <= ORDER_BOOK_MAX_LEVELS) return levels
    return side === 'ask'
        ? levels.slice(Math.max(levels.length - ORDER_BOOK_MAX_LEVELS, 0))
        : levels.slice(0, ORDER_BOOK_MAX_LEVELS)
}

function normalizeSnapshotLevels(levels = [], side) {
    const levelMap = new Map()

    levels.forEach((level) => {
        const [price, amount, ...rest] = level || []
        const priceKey = String(price ?? '')
        if (!priceKey || Number(amount) <= 0) return
        levelMap.set(priceKey, [price, amount, ...rest])
    })

    return trimOrderBookLevels(sortOrderBookLevels(Array.from(levelMap.values()), side), side)
}

function applyOrderBookPatch(currentLevels = [], patchLevels = [], side) {
    const levelMap = new Map()

    currentLevels.forEach((level) => {
        const [price, amount, ...rest] = level || []
        const priceKey = String(price ?? '')
        if (!priceKey || Number(amount) <= 0) return
        levelMap.set(priceKey, [price, amount, ...rest])
    })

    patchLevels.forEach((level) => {
        const [price, amount, ...rest] = level || []
        const priceKey = String(price ?? '')
        if (!priceKey) return

        if (Number(amount) <= 0) {
            levelMap.delete(priceKey)
            return
        }

        levelMap.set(priceKey, [price, amount, ...rest])
    })

    return trimOrderBookLevels(sortOrderBookLevels(Array.from(levelMap.values()), side), side)
}

function ContractOrderBookContainer({ height, symbol, contractType, amountSymbolUnit = 'USDT' }) {
    const orderBookStepSheetRef = useRef(null)
    const mergedOrderBookRef = useRef(null)
    const { orderBook, setOrderBookStepFilter } = useTradeOrderBookRealtime()
    const { steps: orderBookSteps } = useContractOrderBookSteps({ symbol, contractType })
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
        setMergedOrderBook(null)
    }, [symbol, contractType, orderBookPriceStep])

    const orderBookPriceScaleLabel = orderBookPriceStep ?? orderBookSteps[0] ?? '--'
    const orderBookPriceScaleEnabled = orderBookSteps.length > 0

    const { orderBook: snapshotOrderBook } = useContractOrderBookSnapshot({
        symbol,
        contractType,
        step: orderBookPriceStep,
    })

    useEffect(() => {
        if (!orderBookPriceStep || !snapshotOrderBook) return

        const nextSnapshotOrderBook = {
            ...snapshotOrderBook,
            asks: normalizeSnapshotLevels(snapshotOrderBook.asks ?? [], 'ask'),
            bids: normalizeSnapshotLevels(snapshotOrderBook.bids ?? [], 'bid'),
            midPrice: snapshotOrderBook.midPrice ?? null,
            midPriceSub: snapshotOrderBook.midPriceSub ?? snapshotOrderBook.midPrice ?? null,
        }

        mergedOrderBookRef.current = nextSnapshotOrderBook
        setMergedOrderBook(nextSnapshotOrderBook)
    }, [orderBookPriceStep, snapshotOrderBook])

    useEffect(() => {
        if (!orderBookPriceStep || !orderBook || !mergedOrderBookRef.current) return

        const currentOrderBook = mergedOrderBookRef.current
        const nextOrderBook = {
            ...currentOrderBook,
            ...orderBook,
            asks: applyOrderBookPatch(currentOrderBook.asks ?? [], orderBook.asks ?? [], 'ask'),
            bids: applyOrderBookPatch(currentOrderBook.bids ?? [], orderBook.bids ?? [], 'bid'),
            midPrice: orderBook.midPrice ?? currentOrderBook.midPrice ?? null,
            midPriceSub:
                orderBook.midPriceSub ??
                orderBook.midPrice ??
                currentOrderBook.midPriceSub ??
                currentOrderBook.midPrice ??
                null,
        }

        mergedOrderBookRef.current = nextOrderBook
        setMergedOrderBook(nextOrderBook)
    }, [orderBook, orderBookPriceStep])

    const stepDecimals = useMemo(() => {
        if (!orderBookPriceStep) return null
        const str = String(orderBookPriceStep)
        const dot = str.indexOf('.')
        return dot === -1 ? 0 : str.length - dot - 1
    }, [orderBookPriceStep])

    const displayOrderBook = useMemo(() => {
        if (!mergedOrderBook || stepDecimals == null) return mergedOrderBook
        const fmt = (price) => Number(price).toFixed(stepDecimals)
        return {
            ...mergedOrderBook,
            asks: mergedOrderBook.asks?.map(([price, amount, ...rest]) => [
                fmt(price),
                amount,
                ...rest,
            ]),
            bids: mergedOrderBook.bids?.map(([price, amount, ...rest]) => [
                fmt(price),
                amount,
                ...rest,
            ]),
        }
    }, [mergedOrderBook, stepDecimals])

    return (
        <>
            <ContractOrderBook
                height={height}
                {...(displayOrderBook ?? {})}
                amountSymbolUnit={amountSymbolUnit}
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
