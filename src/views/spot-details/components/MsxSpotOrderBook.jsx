import React, { memo, useCallback, useMemo, useRef } from 'react'
import { StyleSheet, View } from 'react-native'

import ContractOrderBook from '@/features/trade/contract/components/ContractOrderBook'
import ContractOrderBookStepSheet from '@/features/trade/contract/components/ContractOrderBookStepSheet'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import { proportionalScale } from '@/utils/size-matters'

// 由步进字符串推断小数位，例如 "0.0001" -> 4
function stepDecimals(step) {
    const str = String(step ?? '')
    const dot = str.indexOf('.')
    return dot === -1 ? 0 : str.length - dot - 1
}

function trimAmount(value) {
    if (!Number.isFinite(value)) return '0'
    return String(Number(value.toFixed(4)))
}

// 按步进对单边盘口做价格聚合并求和数量；asks 向上取整、bids 向下取整。
// 输出统一按价格降序，符合 ContractOrderBook 的展示预期。
function aggregateLevels(levels = [], step, side) {
    if (!Array.isArray(levels) || levels.length === 0) return []
    const stepNum = Number(step)
    if (!(stepNum > 0)) {
        return [...levels]
            .map(([price, amount]) => [String(price), String(amount)])
            .sort((a, b) => Number(b[0]) - Number(a[0]))
    }

    const decimals = stepDecimals(step)
    const buckets = new Map()

    levels.forEach((level) => {
        const price = Number(level?.[0])
        const amount = Number(level?.[1])
        if (!Number.isFinite(price) || !Number.isFinite(amount) || amount <= 0) return

        const units =
            side === 'ask' ? Math.ceil(price / stepNum - 1e-9) : Math.floor(price / stepNum + 1e-9)
        const bucketPrice = (units * stepNum).toFixed(decimals)
        buckets.set(bucketPrice, (buckets.get(bucketPrice) || 0) + amount)
    })

    return Array.from(buckets.entries())
        .map(([price, amount]) => [price, trimAmount(amount)])
        .sort((a, b) => Number(b[0]) - Number(a[0]))
}

/**
 * MSX 现货订单簿（盘口）展示层。
 * 深度数据由父组件通过 useSpotOrderBook / useRwaSpotOrderBook 订阅后传入。
 *
 * @param {boolean} [serverAggregated] v1 假盘服务端已按 step 聚合时为 true，跳过客户端再聚合。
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
    serverAggregated = false,
}) {
    const stepSheetRef = useRef(null)
    const {
        animatedStyle: stepArrowAnimatedStyle,
        openArrow: openStepArrow,
        syncArrow: syncStepArrow,
    } = useBottomSheetArrowAnimation()

    const baseSymbol = useMemo(() => String(symbol || '').replace(/\.M$/i, ''), [symbol])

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
