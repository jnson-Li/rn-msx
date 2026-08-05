import React, { memo, useCallback, useMemo, useRef } from 'react'
import { StyleSheet, View } from 'react-native'

import ContractOrderBook from '@/features/trade/contract/components/ContractOrderBook'
import ContractOrderBookStepSheet from '@/features/trade/contract/components/ContractOrderBookStepSheet'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import { proportionalScale } from '@/utils/size-matters'
import { aggregateLevels } from '@/features/trade/shared/utils/orderBookAggregate'

/**
 * MSX 现货订单簿（盘口）展示层。
 * 深度数据由父组件通过 useSpotOrderBook 订阅后传入，避免与下单区重复订阅。
 */
function MsxSpotOrderBook({
    symbol,
    height,
    currentPrice,
    pricePrecision = 2,
    steps = [],
    selectedStep = null,
    setSelectedStep,
    asks = [],
    bids = [],
    latestPrice = null,
}) {
    const stepSheetRef = useRef(null)
    const {
        animatedStyle: stepArrowAnimatedStyle,
        openArrow: openStepArrow,
        syncArrow: syncStepArrow,
    } = useBottomSheetArrowAnimation()

    const baseSymbol = useMemo(() => String(symbol || '').replace(/\.M$/i, ''), [symbol])

    const midPrice = latestPrice ?? currentPrice

    const displayAsks = useMemo(
        () => aggregateLevels(asks, selectedStep, 'ask'),
        [asks, selectedStep],
    )
    const displayBids = useMemo(
        () => aggregateLevels(bids, selectedStep, 'bid'),
        [bids, selectedStep],
    )
    const midPriceSub = useMemo(
        () => displayAsks?.[displayAsks.length - 1]?.[0] ?? midPrice,
        [displayAsks, midPrice],
    )

    const handleStepPress = useCallback(() => {
        openStepArrow()
        stepSheetRef.current?.open()
    }, [openStepArrow])

    const handleSelectStep = useCallback(
        (step) => {
            setSelectedStep?.(step)
        },
        [setSelectedStep],
    )

    return (
        <View style={[styles.container, typeof height === 'number' && height > 0 && { height }]}>
            <ContractOrderBook
                height={height}
                asks={displayAsks}
                bids={displayBids}
                midPrice={midPrice}
                midPriceSub={midPriceSub}
                amountSymbolUnit={baseSymbol || 'MSX'}
                pricePrecision={Number(pricePrecision ?? 2)}
                priceScaleLabel={selectedStep ?? '--'}
                priceScaleEnabled={steps.length > 0}
                priceScaleArrowAnimatedStyle={stepArrowAnimatedStyle}
                onPriceScalePress={steps.length > 0 ? handleStepPress : undefined}
            />
            <ContractOrderBookStepSheet
                ref={stepSheetRef}
                steps={steps}
                selectedStep={selectedStep}
                onSelect={handleSelectStep}
                onOpenChange={syncStepArrow}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        minHeight: 0,
        marginLeft: proportionalScale(8),
    },
})

export default memo(MsxSpotOrderBook)
