import React, { memo, useEffect, useMemo, useRef, useState } from 'react'

import ContractOrderBook from '@/features/trade/contract/components/ContractOrderBook'
import ContractOrderBookStepSheet from '@/features/trade/contract/components/ContractOrderBookStepSheet'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import { useContractOrderBookSnapshot } from '@/features/trade/contract/hooks/useContractOrderBookSnapshot'
import { useContractOrderBookSteps } from '@/features/trade/contract/hooks/useContractOrderBookSteps'
import { useTradeOrderBookRealtime } from '@/features/trade/shared/context/TradeRealtimeContext'

function ContractOrderBookContainer({ height, symbol, contractType, amountSymbolUnit = 'USDT' }) {
    const orderBookStepSheetRef = useRef(null)
    const { orderBook, setOrderBookStepFilter } = useTradeOrderBookRealtime()
    const { steps: orderBookSteps } = useContractOrderBookSteps({ symbol, contractType })
    const [orderBookPriceStep, setOrderBookPriceStep] = useState(null)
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

    const orderBookPriceScaleLabel = orderBookPriceStep ?? orderBookSteps[0] ?? '--'
    const orderBookPriceScaleEnabled = orderBookSteps.length > 0

    const { orderBook: snapshotOrderBook } = useContractOrderBookSnapshot({
        symbol,
        contractType,
        step: orderBookPriceStep,
    })

    const effectiveOrderBook = useMemo(() => {
        if (!orderBookPriceStep) return null

        const realtimeAsks = orderBook?.asks ?? []
        const realtimeBids = orderBook?.bids ?? []
        const snapshotAsks = snapshotOrderBook?.asks ?? []
        const snapshotBids = snapshotOrderBook?.bids ?? []
        const hasRealtimeAsks = realtimeAsks.length > 0
        const hasRealtimeBids = realtimeBids.length > 0
        const hasRealtimeMidPrice = orderBook?.midPrice != null || orderBook?.midPriceSub != null

        return {
            ...snapshotOrderBook,
            ...orderBook,
            asks: hasRealtimeAsks ? realtimeAsks : snapshotAsks,
            bids: hasRealtimeBids ? realtimeBids : snapshotBids,
            midPrice: hasRealtimeMidPrice
                ? (orderBook?.midPrice ?? snapshotOrderBook?.midPrice ?? null)
                : (snapshotOrderBook?.midPrice ?? null),
            midPriceSub: hasRealtimeMidPrice
                ? (orderBook?.midPriceSub ??
                  orderBook?.midPrice ??
                  snapshotOrderBook?.midPriceSub ??
                  snapshotOrderBook?.midPrice ??
                  null)
                : (snapshotOrderBook?.midPriceSub ?? snapshotOrderBook?.midPrice ?? null),
        }
    }, [orderBook, orderBookPriceStep, snapshotOrderBook])

    const stepDecimals = useMemo(() => {
        if (!orderBookPriceStep) return null
        const str = String(orderBookPriceStep)
        const dot = str.indexOf('.')
        return dot === -1 ? 0 : str.length - dot - 1
    }, [orderBookPriceStep])

    const displayOrderBook = useMemo(() => {
        if (!effectiveOrderBook || stepDecimals == null) return effectiveOrderBook
        const fmt = (price) => Number(price).toFixed(stepDecimals)
        return {
            ...effectiveOrderBook,
            asks: effectiveOrderBook.asks?.map(([price, amount, ...rest]) => [
                fmt(price),
                amount,
                ...rest,
            ]),
            bids: effectiveOrderBook.bids?.map(([price, amount, ...rest]) => [
                fmt(price),
                amount,
                ...rest,
            ]),
        }
    }, [effectiveOrderBook, stepDecimals])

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
