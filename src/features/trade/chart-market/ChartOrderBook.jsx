import React, { memo, useCallback, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useTranslation } from 'react-i18next'

import AppText from '@/components/AppText'
import Icon from '@/components/Icon'
import ContractOrderBookStepSheet from '@/features/trade/contract/components/ContractOrderBookStepSheet'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import { computeOrderBookSidePercents } from '@/features/trade/chart-market/computeOrderBookSidePercents'
import { formatCompactAmount } from '@/features/trade/shared/utils/formatCompactAmount'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const scaleUp = (n) => proportionalScale(n)
const scaleUpV = (n) => proportionalVerticalScale(n)
const scaleUpFont = (n) => proportionalFontScale(n)

const ROW_HEIGHT = scaleUpV(20)
const ROW_GAP = scaleUpV(2)
const VISIBLE_ROWS = 50
const RATIO_BAR_HEIGHT = scaleUp(4)
const RATIO_MIN_FILL = scaleUp(4)
const RATIO_SKEW = '-20deg'

function formatPrice(value, precision = 2) {
    const n = Number(value)
    if (!Number.isFinite(n)) return String(value ?? '--')
    return n.toLocaleString('en-US', {
        minimumFractionDigits: precision,
        maximumFractionDigits: precision,
    })
}

function computeDepths(levels) {
    let max = 0
    levels.forEach((level) => {
        const amount = Number(level?.[1])
        if (Number.isFinite(amount) && amount > max) max = amount
    })
    if (max <= 0) return levels.map(() => 0)
    return levels.map((level) => {
        const amount = Number(level?.[1])
        if (!Number.isFinite(amount) || amount <= 0) return 0
        return Math.min(amount / max, 1)
    })
}

const AskRow = memo(function AskRow({ price, amount, depth }) {
    return (
        <View style={styles.row}>
            <View
                pointerEvents="none"
                style={[
                    styles.depthBarAsk,
                    { width: `${Math.min(Math.max(depth, 0), 1) * 100}%` },
                ]}
                className="bg-[--color-text-down]"
            />
            <AppText
                className="text-[--color-text-primary]"
                style={styles.amountText}
                useFontForAllLanguages
            >
                {amount}
            </AppText>
            <AppText
                className="text-[--color-text-down]"
                style={styles.askPriceText}
                useFontForAllLanguages
            >
                {price}
            </AppText>
        </View>
    )
})

const BidRow = memo(function BidRow({ price, amount, depth }) {
    return (
        <View style={styles.row}>
            <View
                pointerEvents="none"
                style={[
                    styles.depthBarBid,
                    { width: `${Math.min(Math.max(depth, 0), 1) * 100}%` },
                ]}
                className="bg-[--color-text-up]"
            />
            <AppText
                className="text-[--color-text-up]"
                style={styles.bidPriceText}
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
})

const RatioBar = memo(function RatioBar({ askPercent, bidPercent, askRatio, bidRatio }) {
    const askActive = askRatio > 0
    const bidActive = bidRatio > 0

    return (
        <View style={styles.ratioRow}>
            <AppText
                className="text-[--color-text-down]"
                style={styles.ratioLabel}
                useFontForAllLanguages
            >
                {`S ${askPercent}%`}
            </AppText>
            <View style={styles.ratioTrack}>
                {askActive ? (
                    <View
                        className="bg-[--color-text-down]"
                        style={[
                            styles.ratioFill,
                            styles.ratioFillAsk,
                            {
                                flexGrow: askRatio,
                                minWidth: RATIO_MIN_FILL,
                            },
                        ]}
                    />
                ) : null}
                {askActive && bidActive ? (
                    <View className="bg-[--bg-color]" style={styles.ratioSlash} />
                ) : null}
                {bidActive ? (
                    <View
                        className="bg-[--color-text-up]"
                        style={[
                            styles.ratioFill,
                            styles.ratioFillBid,
                            {
                                flexGrow: bidRatio,
                                minWidth: RATIO_MIN_FILL,
                            },
                        ]}
                    />
                ) : null}
            </View>
            <AppText
                className="text-[--color-text-up]"
                style={[styles.ratioLabel, styles.ratioLabelRight]}
                useFontForAllLanguages
            >
                {`${bidPercent}% B`}
            </AppText>
        </View>
    )
})

/**
 * K 线行情页双栏订单簿（左卖 / 右买），对齐 Figma 19656:58253。
 */
function ChartOrderBook({
    asks = [],
    bids = [],
    baseUnit = '',
    steps = [],
    selectedStep = null,
    onSelectStep,
    pricePrecision = 2,
}) {
    const { t } = useTranslation()
    const stepSheetRef = useRef(null)
    const {
        animatedStyle: stepArrowAnimatedStyle,
        openArrow: openStepArrow,
        syncArrow: syncStepArrow,
    } = useBottomSheetArrowAnimation()

    const [localStep, setLocalStep] = useState(selectedStep)
    const activeStep = selectedStep ?? localStep

    const displayAsks = useMemo(() => asks.slice(0, VISIBLE_ROWS), [asks])
    const displayBids = useMemo(() => bids.slice(0, VISIBLE_ROWS), [bids])
    const askDepths = useMemo(() => computeDepths(displayAsks), [displayAsks])
    const bidDepths = useMemo(() => computeDepths(displayBids), [displayBids])
    const sidePercents = useMemo(
        () => computeOrderBookSidePercents(displayAsks, displayBids),
        [displayAsks, displayBids],
    )
    const rowCount = VISIBLE_ROWS

    const handleStepPress = useCallback(() => {
        if (!steps.length) return
        openStepArrow()
        stepSheetRef.current?.open()
    }, [openStepArrow, steps.length])

    const handleSelectStep = useCallback(
        (step) => {
            setLocalStep(step)
            onSelectStep?.(step)
        },
        [onSelectStep],
    )

    const sellLabel = baseUnit
        ? `${t('commonall_enterfield_title_sell')}(${baseUnit})`
        : t('commonall_enterfield_title_sell')
    const buyLabel = baseUnit
        ? `${t('swaptrade_home_txs_buy')}(${baseUnit})`
        : t('swaptrade_home_txs_buy')

    return (
        <View style={styles.container} collapsable={false}>
            <View style={styles.topBlock}>
                <RatioBar
                    askPercent={sidePercents.askPercent}
                    bidPercent={sidePercents.bidPercent}
                    askRatio={sidePercents.askRatio}
                    bidRatio={sidePercents.bidRatio}
                />
                <View style={styles.header}>
                    <AppText
                        className="text-[--color-text-weak]"
                        style={[styles.headerSide, styles.headerSideLeft]}
                        numberOfLines={1}
                    >
                        {sellLabel}
                    </AppText>
                    <Pressable
                        onPress={handleStepPress}
                        disabled={!steps.length}
                        style={styles.stepButton}
                        hitSlop={8}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.stepText}
                            useFontForAllLanguages
                        >
                            {activeStep ?? '--'}
                        </AppText>
                        {steps.length > 0 ? (
                            <Animated.View style={stepArrowAnimatedStyle}>
                                <Icon
                                    size={scaleUp(16)}
                                    className="text-[--color-text]"
                                    icon="&#xe62a;"
                                />
                            </Animated.View>
                        ) : null}
                    </Pressable>
                    <AppText
                        className="text-[--color-text-weak]"
                        style={[styles.headerSide, styles.headerSideRight]}
                        numberOfLines={1}
                    >
                        {buyLabel}
                    </AppText>
                </View>
            </View>

            <View style={styles.columns}>
                <View style={styles.column}>
                    {Array.from({ length: rowCount }).map((_, index) => {
                        const level = displayAsks[index]
                        const price = level?.[0]
                        const amount = level?.[1]
                        return (
                            <AskRow
                                key={`ask-${index}-${price ?? 'empty'}-${amount ?? ''}`}
                                price={
                                    price != null ? formatPrice(price, pricePrecision) : '--'
                                }
                                amount={amount != null ? formatCompactAmount(amount) : '--'}
                                depth={askDepths[index] || 0}
                            />
                        )
                    })}
                </View>
                <View style={styles.columnGap} />
                <View style={styles.column}>
                    {Array.from({ length: rowCount }).map((_, index) => {
                        const level = displayBids[index]
                        const price = level?.[0]
                        const amount = level?.[1]
                        return (
                            <BidRow
                                key={`bid-${index}-${price ?? 'empty'}-${amount ?? ''}`}
                                price={
                                    price != null ? formatPrice(price, pricePrecision) : '--'
                                }
                                amount={amount != null ? formatCompactAmount(amount) : '--'}
                                depth={bidDepths[index] || 0}
                            />
                        )
                    })}
                </View>
            </View>

            <ContractOrderBookStepSheet
                ref={stepSheetRef}
                steps={steps}
                selectedStep={activeStep}
                onSelect={handleSelectStep}
                onOpenChange={syncStepArrow}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: scaleUp(20),
        paddingTop: scaleUpV(8),
        paddingBottom: scaleUpV(16),
    },
    topBlock: {
        gap: scaleUpV(14),
        marginBottom: scaleUpV(14),
    },
    ratioRow: {
        flexDirection: 'row',
        alignItems: 'center',
        height: scaleUpV(20),
        gap: scaleUp(2),
        width: '100%',
    },
    ratioLabel: {
        fontSize: scaleUpFont(10),
        lineHeight: scaleUpFont(14),
        flexShrink: 0,
    },
    ratioLabelRight: {
        textAlign: 'right',
    },
    ratioTrack: {
        flex: 1,
        minWidth: scaleUp(8),
        height: RATIO_BAR_HEIGHT,
        flexDirection: 'row',
        alignItems: 'stretch',
        overflow: 'hidden',
    },
    ratioFill: {
        height: '100%',
        flexShrink: 1,
        flexBasis: 0,
    },
    ratioFillAsk: {
        transform: [{ skewX: RATIO_SKEW }],
        marginLeft: scaleUp(-4),
        marginRight: scaleUp(-2),
    },
    ratioFillBid: {
        transform: [{ skewX: RATIO_SKEW }],
        marginLeft: scaleUp(-2),
        marginRight: scaleUp(-4),
    },
    ratioSlash: {
        width: scaleUp(2),
        marginHorizontal: scaleUp(-1),
        zIndex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    headerSide: {
        flex: 1,
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
    },
    headerSideLeft: {
        textAlign: 'left',
    },
    headerSideRight: {
        textAlign: 'right',
    },
    stepButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleUp(4),
        paddingHorizontal: scaleUp(8),
    },
    stepText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    columns: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    column: {
        flex: 1,
        gap: ROW_GAP,
    },
    columnGap: {
        width: scaleUp(4),
    },
    row: {
        position: 'relative',
        height: ROW_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        overflow: 'hidden',
    },
    depthBarAsk: {
        position: 'absolute',
        right: 0,
        top: 0,
        bottom: 0,
        opacity: 0.12,
    },
    depthBarBid: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        opacity: 0.12,
    },
    amountText: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
        zIndex: 1,
    },
    askPriceText: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
        paddingRight: scaleUp(8),
        zIndex: 1,
    },
    bidPriceText: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
        paddingLeft: scaleUp(6),
        zIndex: 1,
    },
})

export default memo(ChartOrderBook)
