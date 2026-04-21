import React, { useMemo } from 'react'
import { StyleSheet, View } from 'react-native'

import AppText from '@/components/AppText'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

export default function ContractOrderBook({ height, asks, bids, midPrice, midPriceSub }) {
    const askRows = useMemo(
        () =>
            asks || [
                ['26.15', '0.0012'],
                ['26.15', '0.0012'],
                ['26.15', '0.0012'],
                ['26.15', '0.0012'],
                ['26.15', '0.0012'],
            ],
        [asks],
    )
    const bidRows = useMemo(
        () =>
            bids || [
                ['29.07', '1.2312'],
                ['29.07', '1.2312'],
                ['29.07', '1.2312'],
                ['29.07', '1.2312'],
                ['29.07', '1.2312'],
            ],
        [bids],
    )

    return (
        <View style={[styles.container, height ? { height } : null]}>
            <View style={styles.header}>
                <AppText className="text-[--color-text-subtle]" style={styles.headerText}>
                    价格
                </AppText>
                <AppText className="text-[--color-text-subtle]" style={styles.headerText}>
                    数量
                </AppText>
            </View>

            {askRows.map(([price, amount], index) => (
                <OrderBookRow
                    key={`ask-${index}`}
                    price={price}
                    amount={amount}
                    side="ask"
                    depth={0.2 + index * 0.12}
                />
            ))}

            <View style={styles.midPriceWrap}>
                <AppText
                    className="text-[--color-text]"
                    style={styles.midPrice}
                    fontFamily="medium"
                    useFontForAllLanguages
                >
                    {midPrice || '26.15'}
                </AppText>
                <AppText
                    className="text-[--color-text-subtle]"
                    style={styles.midPriceSub}
                    useFontForAllLanguages
                >
                    {midPriceSub || midPrice || '26.15'}
                </AppText>
            </View>

            {bidRows.map(([price, amount], index) => (
                <OrderBookRow
                    key={`bid-${index}`}
                    price={price}
                    amount={amount}
                    side="bid"
                    depth={0.2 + index * 0.12}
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
                className="text-[--color-text]"
                style={styles.amountText}
                useFontForAllLanguages
            >
                {amount}
            </AppText>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: scaleUp(12),
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: scaleUp(4),
    },
    headerText: {
        fontSize: scaleUpFont(11),
        lineHeight: scaleUpFont(16),
    },
    row: {
        position: 'relative',
        minHeight: scaleUp(18),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        overflow: 'hidden',
    },
    depthBar: {
        position: 'absolute',
        right: 0,
        top: 0,
        bottom: 0,
        opacity: 0.14,
    },
    priceText: {
        fontSize: scaleUpFont(11),
        lineHeight: scaleUpFont(16),
        zIndex: 1,
    },
    amountText: {
        fontSize: scaleUpFont(11),
        lineHeight: scaleUpFont(16),
        zIndex: 1,
    },
    midPriceWrap: {
        paddingVertical: scaleUp(4),
    },
    midPrice: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(18),
    },
    midPriceSub: {
        fontSize: scaleUpFont(10),
        lineHeight: scaleUpFont(14),
    },
})
