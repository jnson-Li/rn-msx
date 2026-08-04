import React from 'react'
import { View, StyleSheet, Pressable } from 'react-native'
import Animated from 'react-native-reanimated'
import SkeletonLoading from 'expo-skeleton-loading'

import AppText from '@/components/AppText'
import Blurred3DBadge from '@/components/Blurred3DImage'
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
import { isMiniTickerDashPlaceholder } from '@/features/market/realtime/miniTickerUtils'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)
const hasValue = (value) => value !== undefined && value !== null && value !== ''
const isQuotePlaceholder = (value) => isMiniTickerDashPlaceholder(value)

const TradeSymbolHeader = React.memo(function TradeSymbolHeader({
    displaySymbol,
    price,
    precision,
    change,
    changePercent,
    isFavorite = false,
    theme = 'dark',
    showPriceBlock = true,
    showChartButton = true,
    showFavoriteButton = true,
    showSymbolIcon = false,
    symbolIconSrc,
    symbolIconBadge,
    compact = false,
    forceFavoriteDark = false,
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
    const priceIsPlaceholder = isQuotePlaceholder(price)
    const changeIsPlaceholder = isQuotePlaceholder(changePercent)
    const hasDisplayChange =
        (hasValue(change) && hasValue(changePercent)) || changeIsPlaceholder
    const isNegativeChange =
        !changeIsPlaceholder && hasValue(change) && Number(change) < 0
    const favoriteIconProps = forceFavoriteDark
        ? {
              fill: isFavorite ? '#FEAE2B' : '#000000',
              borderColor: isFavorite ? '#FEAE2B' : '#ffffff',
          }
        : {
              borderColor: isFavorite ? '#FEAE2B' : jsTheme[theme].colorIcon,
              fill: isFavorite ? '#FEAE2B' : theme === 'dark' ? '#000' : '#fff',
          }

    const renderSkeleton = (style) => (
        <SkeletonLoading background={skeletonBackground} highlight={skeletonHighlight}>
            <View className="bg-[--color-background-primary100]" style={style} />
        </SkeletonLoading>
    )

    return (
        <HStack
            className="items-center justify-between w-full"
            style={[styles.container, compact && styles.containerCompact]}
        >
            {showSymbolIcon ? (
                <View style={styles.symbolIconWrap}>
                    <Blurred3DBadge
                        src={symbolIconSrc}
                        containerSize={scaleUp(28)}
                        size={scaleUp(28)}
                        symbol={symbolIconBadge}
                        forceDark
                        circular
                    />
                </View>
            ) : null}
            <HStack className="items-center justify-between flex-1" style={styles.leftContent}>
                <VStack style={styles.headerInfo}>
                    {hasDisplaySymbol ? (
                        <Pressable
                            onPress={onSymbolPress}
                            disabled={!onSymbolPress}
                            style={[styles.symbolRow, { gap: badge ? 0 : scaleUp(4) }]}
                        >
                            <AppText
                                className="font-[600] text-[--color-text]"
                                style={styles.symbolText}
                                fontFamily="semibold"
                                useFontForAllLanguages
                            >
                                {displaySymbol}
                            </AppText>
                            {badge && (
                                <View style={{ marginLeft: ps(6), marginRight: ps(9) }}>
                                    {badge}
                                </View>
                            )}
                            {onSymbolPress ? (
                                <Animated.View style={symbolArrowAnimatedStyle}>
                                    <Icon
                                        size={scaleUp(18)}
                                        className="text-[--color-text]"
                                        icon="&#xe62a;"
                                    />
                                </Animated.View>
                            ) : null}
                        </Pressable>
                    ) : (
                        renderSkeleton(styles.headerTitleSkeleton)
                    )}
                    {showPriceBlock && (
                        <HStack className="" style={styles.priceBlock}>
                            {hasDisplayPrice ? (
                                <AppText
                                    className="text-[--color-text] font-[500]"
                                    style={styles.changeText}
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    {priceIsPlaceholder
                                        ? '$--'
                                        : '$' +
                                          formatNumberWithCommasFixed2(
                                              price,
                                              '--',
                                              precision,
                                              false,
                                          )}
                                </AppText>
                            ) : (
                                renderSkeleton(styles.priceSkeleton)
                            )}
                            {hasDisplayChange ? (
                                <HStack
                                    className="flex-row items-center"
                                    // style={{ backgroundColor: 'blue' }}
                                >
                                    {!changeIsPlaceholder ? (
                                        <Icon
                                            size={scaleUp(16)}
                                            className={`font-[500]  ${
                                                isNegativeChange
                                                    ? 'text-[--color-text-down]'
                                                    : 'rotate-180 text-[--color-text-up]'
                                            }`}
                                            icon="&#xe62a;"
                                        />
                                    ) : null}
                                    <AppText
                                        className={`font-[500] flex flex-row items-center text-right ${
                                            changeIsPlaceholder
                                                ? 'text-[--color-text]'
                                                : isNegativeChange
                                                  ? 'text-[--color-text-down]'
                                                  : 'text-[--color-text-up]'
                                        }`}
                                        style={styles.changeText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {changeIsPlaceholder
                                            ? '--'
                                            : truncateDecimals(changePercent, 2) + '%'}
                                    </AppText>
                                </HStack>
                            ) : (
                                renderSkeleton(styles.changeSkeleton)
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
                            <FavoriteIcon {...favoriteIconProps} />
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
        paddingBottom: scaleUp(12),
    },
    containerCompact: {
        paddingHorizontal: 0,
        paddingTop: 0,
        paddingBottom: 0,
    },
    symbolIconWrap: {
        marginRight: scaleUp(8),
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
        // lineHeight: scaleUpFont(26),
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
        fontSize: scaleUpFont(12),
        lineHeight: 'normal',
    },
    priceSkeleton: {
        width: scaleUp(88),
        height: scaleUpVertical(20),
        borderRadius: scaleUp(4),
    },
    changeSkeleton: {
        width: scaleUp(108),
        height: scaleUpVertical(20),
        borderRadius: scaleUp(4),
    },
    favoriteButton: {
        borderRadius: scaleUp(4),
        padding: scaleUp(4),
    },
})
