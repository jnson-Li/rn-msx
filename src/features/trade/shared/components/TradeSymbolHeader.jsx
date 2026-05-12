import React, { useEffect, useState } from 'react'
import { View, StyleSheet, Pressable } from 'react-native'
import Animated from 'react-native-reanimated'
import SkeletonLoading from 'expo-skeleton-loading'

import AppText from '@/components/AppText'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import Icon from '@/components/Icon'
import KlineIcon from '@/assets/icon/trade/KlineIcon'
import { HStack, VStack } from '@/components/ui'
import { jsTheme } from '@/theme/jstheme'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
    ps,
} from '@/utils/size-matters'
import { truncateDecimals } from '@/utils/utils.js'
import { formatNumberWithCommasFixed2, truncateDecimals2 } from '@/utils/utils'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)
const hasValue = (value) => value !== undefined && value !== null && value !== ''

/** 短时等待行情时不立刻闪骨架；超时仍无数据再显示骨架 */
const QUOTE_SKELETON_DELAY_MS = 50

const TradeSymbolHeader = React.memo(function TradeSymbolHeader({
    displaySymbol,
    price,
    change,
    changePercent,
    isFavorite = false,
    theme = 'dark',
    showChartButton = true,
    showFavoriteButton = true,
    badge,
    onSymbolPress,
    symbolArrowAnimatedStyle,
    onChartPress,
    onFavoritePress,
    activeMode,
}) {
    const skeletonBackground = theme === 'light' ? '#d9d9d9' : '#555555'
    const skeletonHighlight = theme === 'light' ? '#ffffff' : '#666666'
    const hasDisplaySymbol = hasValue(displaySymbol)
    const hasDisplayPrice = hasValue(price)
    const hasDisplayChange = hasValue(change) && hasValue(changePercent)
    const isNegativeChange = Number(change) < 0

    const quoteIncomplete = showChartButton && (!hasDisplayPrice || !hasDisplayChange)
    const [showDelayedQuoteSkeleton, setShowDelayedQuoteSkeleton] = useState(false)
    console.log('[ activeMode ] >', activeMode)
    useEffect(() => {
        if (!quoteIncomplete) {
            setShowDelayedQuoteSkeleton(false)
            return undefined
        }
        const t = setTimeout(() => setShowDelayedQuoteSkeleton(true), QUOTE_SKELETON_DELAY_MS)
        return () => clearTimeout(t)
    }, [quoteIncomplete, displaySymbol])

    const renderSkeleton = (style) => (
        <SkeletonLoading background={skeletonBackground} highlight={skeletonHighlight}>
            <View className="bg-[--color-background-primary100]" style={style} />
        </SkeletonLoading>
    )

    return (
        <HStack className="items-center justify-between w-full" style={styles.container}>
            <HStack className="items-center justify-between flex-1" style={styles.leftContent}>
                <VStack style={styles.headerInfo}>
                    {hasDisplaySymbol ? (
                        <Pressable
                            onPress={onSymbolPress}
                            style={[styles.symbolRow, { gap: badge ? 0 : scaleUp(4) }]}
                        >
                            <AppText
                                className="font-[500] text-[--color-text]"
                                style={styles.symbolText}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {displaySymbol}
                            </AppText>
                            {badge && (
                                <View style={{ marginLeft: ps(6), marginRight: ps(9) }}>
                                    {badge}
                                </View>
                            )}
                            <Animated.View style={symbolArrowAnimatedStyle}>
                                <Icon
                                    size={scaleUp(18)}
                                    className="text-[--color-text]"
                                    icon="&#xe62a;"
                                />
                            </Animated.View>
                        </Pressable>
                    ) : (
                        renderSkeleton(styles.headerTitleSkeleton)
                    )}
                    {showChartButton && (
                        <HStack className="" style={styles.priceBlock}>
                            {hasDisplayPrice ? (
                                <AppText
                                    className="text-[--color-text] font-[500]"
                                    style={styles.changeText}
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    {'$' +
                                        formatNumberWithCommasFixed2(
                                            price,
                                            '--',
                                            activeMode == 'spot' ? 2 : undefined,
                                        )}
                                </AppText>
                            ) : showDelayedQuoteSkeleton ? (
                                renderSkeleton(styles.priceSkeleton)
                            ) : (
                                <View style={styles.quoteSkeletonHold} />
                            )}
                            {hasDisplayChange ? (
                                <HStack className="flex-row items-center">
                                    <Icon
                                        size={scaleUp(18)}
                                        className={`font-[500] mt-0.5 ${
                                            isNegativeChange
                                                ? 'text-[--color-text-down]'
                                                : 'rotate-180 text-[--color-text-up]'
                                        }`}
                                        icon="&#xe62a;"
                                    />
                                    <AppText
                                        className={`font-[500] flex flex-row items-center text-right ${
                                            isNegativeChange
                                                ? 'text-[--color-text-down]'
                                                : 'text-[--color-text-up]'
                                        }`}
                                        style={styles.changeText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {truncateDecimals(changePercent, 2) + '%'}
                                    </AppText>
                                </HStack>
                            ) : showDelayedQuoteSkeleton ? (
                                renderSkeleton(styles.changeSkeleton)
                            ) : (
                                <View style={styles.quoteSkeletonHoldWide} />
                            )}
                        </HStack>
                    )}
                </VStack>
                <HStack className="items-center justify-end gap-2">
                    {showFavoriteButton ? (
                        <Pressable
                            onPress={onFavoritePress}
                            className="flex-row items-center justify-center"
                            style={styles.favoriteButton}
                        >
                            <FavoriteIcon
                                borderColor={isFavorite ? '#FEAE2B' : jsTheme[theme].colorIcon}
                                fill={isFavorite ? '#FEAE2B' : theme === 'dark' ? '#000' : '#fff'}
                            />
                        </Pressable>
                    ) : null}
                    {showChartButton ? (
                        <Pressable
                            onPress={onChartPress}
                            className="flex-row items-center justify-center"
                            style={styles.favoriteButton}
                        >
                            <KlineIcon size={scaleUp(16)} />
                        </Pressable>
                    ) : null}
                </HStack>
            </HStack>
        </HStack>
    )
})

export default TradeSymbolHeader

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: scaleUp(16),
        paddingTop: scaleUp(16),
    },
    leftContent: {
        gap: scaleUp(4),
    },
    headerInfo: {
        justifyContent: 'center',
    },
    symbolRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    symbolText: {
        fontSize: scaleUpFont(20),
        lineHeight: scaleUpFont(26),
    },
    symbolTextWeak: {
        fontSize: scaleUpFont(17),
        lineHeight: scaleUpFont(24),
    },
    headerTitleSkeleton: {
        width: scaleUp(116),
        height: scaleUpVertical(20),
        borderRadius: scaleUp(4),
        marginBottom: scaleUpVertical(6),
    },
    priceBlock: {
        gap: scaleUpVertical(4),
    },
    changeText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    priceSkeleton: {
        width: scaleUp(88),
        height: scaleUpVertical(20),
        borderRadius: scaleUp(4),
    },
    quoteSkeletonHold: {
        width: scaleUp(88),
        height: scaleUpVertical(20),
        opacity: 0,
    },
    changeSkeleton: {
        width: scaleUp(108),
        height: scaleUpVertical(20),
        borderRadius: scaleUp(4),
    },
    quoteSkeletonHoldWide: {
        width: scaleUp(108),
        height: scaleUpVertical(20),
        opacity: 0,
    },
    favoriteButton: {
        borderRadius: scaleUp(4),
        padding: scaleUp(4),
    },
})
