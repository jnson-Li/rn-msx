import React, { memo, useCallback, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'

import AppText from '@/components/AppText'
import { useContractOrderBookDisplay } from '@/features/trade/contract/hooks/useContractOrderBookDisplay'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'
import Icon from '@/components/Icon'
import { useTranslation } from 'react-i18next'
import { useTradeMarketRealtime } from '@/features/trade/shared/context/TradeRealtimeContext'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'
import { OrderBookViewBothIcon, OrderBookViewBuyIcon, OrderBookViewSellIcon } from '@/assets/icon'

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)
const ROW_GAP = scaleUp(2)
const BOTTOM_AREA_HEIGHT = scaleUp(24)
const BOTTOM_BAR_HEIGHT = scaleUp(22)
const MID_PRICE_VERTICAL_PADDING = scaleUp(8)
const MID_PRICE_LINE_HEIGHT = scaleUpFont(24)
const MID_PRICE_SUB_LINE_HEIGHT = scaleUpFont(16)
const MID_PRICE_HEIGHT =
    MID_PRICE_VERTICAL_PADDING * 2 + MID_PRICE_LINE_HEIGHT + MID_PRICE_SUB_LINE_HEIGHT

function ContractOrderBook({
    height,
    asks,
    bids,
    midPrice,
    midPriceSub,
    amountSymbolUnit = 'USDT',
    pricePrecision = 2,
    priceScaleLabel = '1',
    priceScaleEnabled = false,
    onPriceScalePress,
    priceScaleArrowAnimatedStyle,
}) {
    const { t } = useTranslation()
    const [rowsAreaHeight, setRowsAreaHeight] = useState(0)
    const [viewIconIndex, setViewIconIndex] = useState(0)
    const viewModes = ['both', 'buy', 'sell']
    const { market } = useTradeMarketRealtime()
    const currentViewMode = viewModes[viewIconIndex]
    const showAsks = currentViewMode !== 'buy'
    const showBids = currentViewMode !== 'sell'
    const showMidPrice = currentViewMode === 'both'
    const midHeight = showMidPrice ? MID_PRICE_HEIGHT : 0

    const handleRowsAreaLayout = useCallback((e) => {
        const nextHeight = Math.round(e.nativeEvent.layout.height)

        setRowsAreaHeight((prev) => {
            if (Math.abs(prev - nextHeight) < 2) return prev
            return nextHeight
        })
    }, [])

    const { visibleAsks, visibleBids, rowHeight } = useContractOrderBookDisplay({
        asks,
        bids,
        height: rowsAreaHeight,
        headerHeight: 0,
        midHeight,
        viewMode: currentViewMode,
    })
    const viewIcons = [OrderBookViewBothIcon, OrderBookViewBuyIcon, OrderBookViewSellIcon]
    const CurrentViewIcon = viewIcons[viewIconIndex]

    return (
        <View style={[styles.container, height ? { height } : null]}>
            <View style={styles.header}>
                <View className="flex-col">
                    <AppText className="text-[--color-text-subtle]" style={styles.headerText}>
                        {t('commonall_enterfield_title_price')}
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
                        {t('commonall_enterfield_text_quantity')}
                    </AppText>
                    <AppText className="text-[--color-text-subtle]" style={styles.headerText}>
                        ({amountSymbolUnit})
                    </AppText>
                </View>
            </View>

            <View style={styles.rowsArea} onLayout={handleRowsAreaLayout}>
                {showAsks &&
                    visibleAsks.map(([price, amount, depth], index) => (
                        <MemoOrderBookRow
                            key={`ask-${index}-${price}`}
                            price={price}
                            amount={amount}
                            side="ask"
                            depth={depth}
                            rowHeight={rowHeight}
                        />
                    ))}

                {showMidPrice && (
                    <View style={styles.midPriceWrap}>
                        <AppText
                            className="text-[--color-text]"
                            style={styles.midPrice}
                            fontFamily="medium"
                            useFontForAllLanguages
                        >
                            {formatNumberWithCommasFixed2(
                                midPrice || market?.latestPrice,
                                '--',
                                pricePrecision,
                            )}
                        </AppText>
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={styles.midPriceSub}
                            useFontForAllLanguages
                        >
                            {formatNumberWithCommasFixed2(
                                midPriceSub || midPrice,
                                '--',
                                pricePrecision,
                            )}
                        </AppText>
                    </View>
                )}

                {showBids &&
                    visibleBids.map(([price, amount, depth], index) => (
                        <MemoOrderBookRow
                            key={`bid-${index}-${price}`}
                            price={price}
                            amount={amount}
                            side="bid"
                            depth={depth}
                            rowHeight={rowHeight}
                        />
                    ))}
            </View>
            {/* 底部操作 视图切换 */}
            <View style={[styles.bottomArea]}>
                <View className="flex-row  justify-between" style={[styles.bottomBar]}>
                    <Pressable
                        className="bg-[--color-border-header]"
                        style={[styles.depthSelect, styles.blockBr]}
                        disabled={!priceScaleEnabled}
                        onPress={priceScaleEnabled ? onPriceScalePress : undefined}
                    >
                        <AppText className="text-[--color-text]" style={styles.depthSelectText}>
                            {priceScaleLabel}
                        </AppText>
                        <Animated.View style={priceScaleArrowAnimatedStyle}>
                            <Icon
                                size={scaleUp(18)}
                                className="text-[--color-text]"
                                icon="&#xe62a;"
                            />
                        </Animated.View>
                    </Pressable>

                    <Pressable
                        className="bg-[--color-border-header]"
                        style={[styles.displaySwitch, styles.blockBr]}
                        onPress={() => setViewIconIndex((prev) => (prev + 1) % viewIcons.length)}
                    >
                        <CurrentViewIcon />
                    </Pressable>
                </View>
            </View>
        </View>
    )
}

function OrderBookRow({ price, amount, side, depth, rowHeight }) {
    const isAsk = side === 'ask'
    const contentHeight = Math.max(0, rowHeight - ROW_GAP)

    return (
        <View style={[styles.row, { height: contentHeight }]}>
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
        prev.depth === next.depth &&
        prev.rowHeight === next.rowHeight,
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
    rowsArea: {
        flex: 1,
        overflow: 'hidden',
    },
    headerText: {
        fontSize: scaleUpFont(10),
        lineHeight: scaleUpFont(14),
    },
    row: {
        position: 'relative',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        overflow: 'hidden',
        marginBottom: ROW_GAP,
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
        lineHeight: scaleUpFont(16),
        zIndex: 1,
    },
    amountText: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
        zIndex: 1,
    },
    midPriceWrap: {
        paddingVertical: MID_PRICE_VERTICAL_PADDING,
    },
    midPrice: {
        fontSize: scaleUpFont(16),
        lineHeight: MID_PRICE_LINE_HEIGHT,
    },
    midPriceSub: {
        fontSize: scaleUpFont(12),
        lineHeight: MID_PRICE_SUB_LINE_HEIGHT,
    },
    bottomArea: {
        height: BOTTOM_AREA_HEIGHT,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    bottomBar: {
        minHeight: BOTTOM_BAR_HEIGHT,
        gap: scaleUp(12),
    },
    blockBr: {
        borderRadius: scaleUp(4),
    },
    depthSelect: {
        flex: 1,
        paddingHorizontal: scaleUp(8),
        paddingVertical: scaleUp(2),
        minHeight: BOTTOM_BAR_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    depthSelectText: {
        fontSize: scaleUpFont(12),
        fontWeight: '400',
    },
    displaySwitch: {
        width: scaleUp(26),
        height: BOTTOM_BAR_HEIGHT,
        // padding: scaleUp(4),
        alignItems: 'center',
        flexShrink: 1,
        justifyContent: 'center',
    },
})

export default memo(
    ContractOrderBook,
    (prev, next) =>
        prev.height === next.height &&
        prev.midPrice === next.midPrice &&
        prev.midPriceSub === next.midPriceSub &&
        prev.asks === next.asks &&
        prev.bids === next.bids &&
        prev.amountSymbolUnit === next.amountSymbolUnit &&
        prev.pricePrecision === next.pricePrecision &&
        prev.priceScaleLabel === next.priceScaleLabel &&
        prev.priceScaleEnabled === next.priceScaleEnabled &&
        prev.onPriceScalePress === next.onPriceScalePress,
)
