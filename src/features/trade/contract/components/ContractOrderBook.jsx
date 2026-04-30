import React, { memo } from 'react'
import { StyleSheet, View } from 'react-native'

import AppText from '@/components/AppText'
import { useContractOrderBookDisplay } from '@/features/trade/contract/hooks/useContractOrderBookDisplay'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)
const ROW_HEIGHT = scaleUp(18)

function ContractOrderBook({ height, asks, bids, midPrice, midPriceSub }) {
    const { visibleAsks, visibleBids } = useContractOrderBookDisplay({ asks, bids, height })

    return (
        <View style={[styles.container, height ? { height } : null]}>
            <View style={styles.header}>
                <View className="flex-col">
                    <AppText className="text-[--color-text-subtle]" style={styles.headerText}>
                        价格
                    </AppText>
                    <AppText className="text-[--color-text-subtle]" style={styles.headerText}>
                        (USDT)
                    </AppText>
                </View>
                <View className="flex-col">
                    <AppText
                        className="text-[--color-text-subtle] self-end"
                        style={styles.headerText}
                    >
                        数量
                    </AppText>
                    <AppText className="text-[--color-text-subtle]" style={styles.headerText}>
                        (USDT)
                    </AppText>
                </View>
            </View>

            {visibleAsks.map(([price, amount, depth], index) => (
                <MemoOrderBookRow
                    key={`ask-${index}-${price}`}
                    price={price}
                    amount={amount}
                    side="ask"
                    depth={depth}
                />
            ))}

            <View style={styles.midPriceWrap}>
                <AppText
                    className="text-[--color-text]"
                    style={styles.midPrice}
                    fontFamily="medium"
                    useFontForAllLanguages
                >
                    {midPrice}
                </AppText>
                <AppText
                    className="text-[--color-text-subtle]"
                    style={styles.midPriceSub}
                    useFontForAllLanguages
                >
                    {midPriceSub || midPrice}
                </AppText>
            </View>

            {visibleBids.map(([price, amount, depth], index) => (
                <MemoOrderBookRow
                    key={`bid-${index}-${price}`}
                    price={price}
                    amount={amount}
                    side="bid"
                    depth={depth}
                />
            ))}
        </View>
    )
}

function OrderBookRow({ price, amount, side, depth }) {
    const isAsk = side === 'ask'

    return (
        <View style={styles.row}>
            <View
                pointerEvents="none"
                style={[
                    styles.depthBar,
                    {
                        width: `${Math.min(depth, 1) * 100}%`,
                    },
                ]}
                className={isAsk ? 'bg-[--color-text-down]' : 'bg-[--color-text-up]'}
            />
            <AppText
                className={isAsk ? 'text-[--color-text-down]' : 'text-[--color-text-up]'}
                style={styles.priceText}
                useFontForAllLanguages
            >
                {price}
            </AppText>
            <AppText
                className="text-[--color-text-primary]"
                style={styles.amountText}
                useFontForAllLanguages
            >
                {amount}
            </AppText>
        </View>
    )
}

const MemoOrderBookRow = memo(
    OrderBookRow,
    (prev, next) =>
        prev.price === next.price &&
        prev.amount === next.amount &&
        prev.side === next.side &&
        prev.depth === next.depth,
)

const styles = StyleSheet.create({
    container: {
        flex: 1,
        overflow: 'hidden',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: scaleUp(4),
    },
    headerText: {
        fontSize: scaleUpFont(10),
        lineHeight: scaleUpFont(14),
    },
    row: {
        position: 'relative',
        minHeight: ROW_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        overflow: 'hidden',
        marginBottom: scaleUp(2),
    },
    depthBar: {
        position: 'absolute',
        right: 0,
        top: 0,
        bottom: 0,
        opacity: 0.14,
    },
    priceText: {
        fontSize: scaleUpFont(12),
        lineHeight: 'normal',
        zIndex: 1,
    },
    amountText: {
        fontSize: scaleUpFont(12),
        lineHeight: 'normal',
        zIndex: 1,
    },
    midPriceWrap: {
        paddingVertical: scaleUp(8),
    },
    midPrice: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(24),
    },
    midPriceSub: {
        fontSize: scaleUpFont(12),
    },
})

export default memo(
    ContractOrderBook,
    (prev, next) =>
        prev.height === next.height &&
        prev.midPrice === next.midPrice &&
        prev.midPriceSub === next.midPriceSub &&
        prev.asks === next.asks &&
        prev.bids === next.bids,
)
