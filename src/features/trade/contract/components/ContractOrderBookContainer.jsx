import React, { memo, useCallback, useRef } from 'react'

import ContractOrderBook from '@/features/trade/contract/components/ContractOrderBook'
import ContractOrderBookStepSheet from '@/features/trade/contract/components/ContractOrderBookStepSheet'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import { useMergedContractOrderBook } from '@/features/trade/contract/hooks/useMergedContractOrderBook'

function ContractOrderBookContainer({
    height,
    symbol,
    contractType,
    amountSymbolUnit = 'USDT',
    pricePrecision = 2,
}) {
    const orderBookStepSheetRef = useRef(null)
    const {
        steps,
        selectedStep,
        setSelectedStep,
        displayOrderBook,
        priceScaleLabel,
        priceScaleEnabled,
    } = useMergedContractOrderBook({ symbol, contractType })
    const {
        animatedStyle: orderBookArrowAnimatedStyle,
        openArrow: openOrderBookArrow,
        syncArrow: syncOrderBookArrow,
    } = useBottomSheetArrowAnimation()

    const handlePriceScalePress = useCallback(() => {
        openOrderBookArrow()
        orderBookStepSheetRef.current?.open()
    }, [openOrderBookArrow])

    return (
        <>
            <ContractOrderBook
                height={height}
                {...(displayOrderBook ?? {})}
                amountSymbolUnit={amountSymbolUnit}
                pricePrecision={pricePrecision}
                priceScaleLabel={priceScaleLabel}
                priceScaleEnabled={priceScaleEnabled}
                priceScaleArrowAnimatedStyle={orderBookArrowAnimatedStyle}
                onPriceScalePress={priceScaleEnabled ? handlePriceScalePress : undefined}
            />
            <ContractOrderBookStepSheet
                ref={orderBookStepSheetRef}
                steps={steps}
                selectedStep={selectedStep}
                onSelect={setSelectedStep}
                onOpenChange={syncOrderBookArrow}
            />
        </>
    )
}

export default memo(ContractOrderBookContainer)
