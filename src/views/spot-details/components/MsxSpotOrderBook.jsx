import React, { memo, useCallback, useMemo, useRef } from 'react'
import { StyleSheet, View } from 'react-native'

import ContractOrderBook from '@/features/trade/contract/components/ContractOrderBook'
import ContractOrderBookStepSheet from '@/features/trade/contract/components/ContractOrderBookStepSheet'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import { proportionalScale } from '@/utils/size-matters'

import { useSpotOrderBook } from '../hooks/useSpotOrderBook'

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
            side === 'ask'
                ? Math.ceil(price / stepNum - 1e-9)
                : Math.floor(price / stepNum + 1e-9)
        const bucketPrice = (units * stepNum).toFixed(decimals)
        buckets.set(bucketPrice, (buckets.get(bucketPrice) || 0) + amount)
    })

    return Array.from(buckets.entries())
        .map(([price, amount]) => [price, trimAmount(amount)])
        .sort((a, b) => Number(b[0]) - Number(a[0]))
}

/**
 * MSX 现货订单簿（盘口）。
 * 数据来源：
 * - 价格步进：REST /api/v1/stock/market/price-steps/{symbol}
 * - 初始快照：REST /api/v1/stock/market/orderbook/{symbol}
 * - 实时增量/最新价：spot 专用 WS（{symbol}@order_book_update / {symbol}@ticker）
 * 合并基于全精度原始价位，展示时按所选步长聚合。
 */
function MsxSpotOrderBook({ symbol, height, currentPrice }) {
    const stepSheetRef = useRef(null)
    const {
        animatedStyle: stepArrowAnimatedStyle,
        openArrow: openStepArrow,
        syncArrow: syncStepArrow,
    } = useBottomSheetArrowAnimation()

    const baseSymbol = useMemo(() => String(symbol || '').replace(/\.M$/i, ''), [symbol])

    const { steps, selectedStep, setSelectedStep, asks, bids, latestPrice } =
        useSpotOrderBook(symbol)

    const midPrice = latestPrice ?? currentPrice

    const displayAsks = useMemo(
        () => aggregateLevels(asks, selectedStep, 'ask'),
        [asks, selectedStep],
    )
    const displayBids = useMemo(
        () => aggregateLevels(bids, selectedStep, 'bid'),
        [bids, selectedStep],
    )

    const handleStepPress = useCallback(() => {
        openStepArrow()
        stepSheetRef.current?.open()
    }, [openStepArrow])

    return (
        <View style={[styles.container, typeof height === 'number' && height > 0 && { height }]}>
            <ContractOrderBook
                height={height}
                asks={displayAsks}
                bids={displayBids}
                midPrice={midPrice}
                midPriceSub={midPrice}
                amountSymbolUnit={baseSymbol || 'MSX'}
                priceScaleLabel={selectedStep ?? '--'}
                priceScaleEnabled={steps.length > 0}
                priceScaleArrowAnimatedStyle={stepArrowAnimatedStyle}
                onPriceScalePress={steps.length > 0 ? handleStepPress : undefined}
            />
            <ContractOrderBookStepSheet
                ref={stepSheetRef}
                steps={steps}
                selectedStep={selectedStep}
                onSelect={setSelectedStep}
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
        overflow: 'hidden',
    },
})

export default memo(MsxSpotOrderBook)
