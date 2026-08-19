import React, { memo, useCallback, useMemo, useRef } from 'react'
import { StyleSheet, View } from 'react-native'

import ContractOrderBook from '@/features/trade/contract/components/ContractOrderBook'
import ContractOrderBookStepSheet from '@/features/trade/contract/components/ContractOrderBookStepSheet'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import { proportionalScale } from '@/utils/size-matters'
import { aggregateLevels } from '@/features/trade/shared/utils/orderBookAggregate'
import { getOrderBookAmountUnit } from '@/features/trade/contract/utils/quantityUnit'

/**
 * MSX 现货订单簿（盘口）展示层。
 * 深度数据由父组件通过 useMergedSpotOrderBook 订阅后传入。
 *
 * @param {boolean} [serverAggregated] v1 假盘服务端已按 step 聚合时为 true，跳过客户端再聚合。
 */
function MsxSpotOrderBook({
    symbol,
    source = 'cryptoSpot',
    height,
    currentPrice,
    pricePrecision = 2,
    steps = [],
    selectedStep = null,
    setSelectedStep,
    asks = [],
    bids = [],
    latestPrice = null,
    serverAggregated = false,
}) {
    const stepSheetRef = useRef(null)
    const {
        animatedStyle: stepArrowAnimatedStyle,
        openArrow: openStepArrow,
        syncArrow: syncStepArrow,
    } = useBottomSheetArrowAnimation()

    const amountSymbolUnit = useMemo(
        () => getOrderBookAmountUnit(source, symbol),
        [source, symbol],
    )

    const midPrice = latestPrice ?? currentPrice

    const displayAsks = useMemo(() => {
        if (serverAggregated) {
            return [...(asks || [])]
                .map(([price, amount]) => [String(price), String(amount)])
                .sort((a, b) => Number(b[0]) - Number(a[0]))
        }
        return aggregateLevels(asks, selectedStep, 'ask')
    }, [asks, selectedStep, serverAggregated])

    const displayBids = useMemo(() => {
        if (serverAggregated) {
            return [...(bids || [])]
                .map(([price, amount]) => [String(price), String(amount)])
                .sort((a, b) => Number(b[0]) - Number(a[0]))
        }
        return aggregateLevels(bids, selectedStep, 'bid')
    }, [bids, selectedStep, serverAggregated])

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
                amountSymbolUnit={amountSymbolUnit}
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
