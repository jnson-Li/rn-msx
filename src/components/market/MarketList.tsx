import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
    Dimensions,
    FlatList,
    findNodeHandle,
    GestureResponderEvent,
    LayoutChangeEvent,
    ListRenderItem,
    Modal,
    NativeScrollEvent,
    NativeSyntheticEvent,
    Platform,
    Pressable,
    StyleSheet,
    UIManager,
    View,
} from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, {
    runOnJS,
    type SharedValue,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated'
import type { MarketRowItem, SortState } from '@/types/market'
import MarketSkeletonList from './MarketSkeletonList'
import { t } from 'i18next'
import { useTranslation } from 'react-i18next'
import { truncateDecimals2 } from '@/utils/utils'
import Blurred3DBadge from '../Blurred3DImage'
import navigation from '@/navigation/navigation'
import NetworkError from '@/assets/icon/NetworkError'
import AppButton from '../AppButton'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import AppText from '@/components/AppText'
import SortToggle from '@/components/SortToggle'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { favoriteAdd, favoriteDelete } from '@/api/us-trade'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { useToast } from '@/hooks/useToast.jsx'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch } from '@/store'
import {
    addFavoriteSymbols,
    bumpFavoritesVersion,
    bumpFavoriteSilentRefreshVersion,
    removeFavoriteSymbol,
} from '@/store/slices/favorite-slice'
import { updateMarketFavoriteStatus } from '@/store/slices/market-data-slice'
import * as Haptics from 'expo-haptics'
import { jsTheme } from '@/theme/jstheme'

interface Props {
    scrollEnabled?: boolean
    items: MarketRowItem[]
    loading: boolean
    error: string | null
    hasRequested?: boolean
    limit?: number
    showHeader?: boolean
    sortState?: SortState
    onPressSortPrice?: () => void
    onPressSortChange?: () => void
    emptyText?: string
    contentContainerStyle?: object
    activeCategoryKey?: string
    onPressMore?: () => void
    showEmptyActionButton?: boolean
    shouldDisableItemPress?: () => boolean
    isFavoritesList?: boolean
    dragSortEnabled?: boolean
    onDragSortEnd?: (items: MarketRowItem[]) => void | Promise<void>
}

type ToastInstance = {
    show?: (options: {
        message: string
        duration?: number
        position?: string
        offset?: number
        type?: string
    }) => void
}

const scaleUp = (size: number) => proportionalScale(size)
const scaleUpVertical = (size: number) => proportionalVerticalScale(size)
const scaleUpFont = (size: number) => proportionalFontScale(size)

const FAVORITE_POPOVER_WIDTH = scaleUp(44)
const FAVORITE_POPOVER_HEIGHT = scaleUpVertical(40)
const FAVORITE_POPOVER_GAP = Platform.OS === 'android' ? 0 : scaleUpVertical(10)
const FAVORITE_POPOVER_ANDROID_ANCHOR_OFFSET = scaleUpVertical(20)
const FAVORITE_POPOVER_BACKGROUND = '#3A3A3A'
const FAVORITE_ICON_ACTIVE_COLOR = '#FEAE2B'
const MARKET_ROW_HEIGHT = scaleUpVertical(56)
const DRAG_SORT_LONG_PRESS_DELAY_MS = 1000
const FAVORITE_LONG_PRESS_DELAY_MS = 2000
const DRAG_MOVE_THRESHOLD = 4
const DRAG_ACTIVE_BORDER_COLOR = 'rgba(188, 255, 47, 0.72)'
const DRAG_ACTIVE_SHADOW_OFFSET_Y = scaleUpVertical(6)
const DRAG_ACTIVE_SHADOW_RADIUS = scaleUp(10)

const triggerDragReadyHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined)
}

const triggerDragMoveHaptic = () => {
    Haptics.selectionAsync().catch(() => undefined)
}

const isFavoriteValue = (value: MarketRowItem['isFavorite'] | MarketRowItem['is_favorite']) =>
    value === true || value === 1

const getItemFavoriteValue = (item: MarketRowItem) =>
    isFavoriteValue(item.isFavorite ?? item.is_favorite)

const getFavoriteProduct = (item: MarketRowItem) => {
    const product = Number(item.product ?? item.favoriteType ?? item.type)
    return Number.isFinite(product) ? product : undefined
}

const getFavoriteType = (item: MarketRowItem) => getFavoriteProduct(item) ?? 1

const getMarketListItemKey = (item: MarketRowItem, index: number) => {
    const product = getFavoriteProduct(item) ?? ''
    const favId = item.fav_id
    const normalizedFavId = favId === undefined || favId === null || favId === '' ? 'no-fav' : favId

    return `${normalizedFavId}:${item.symbol}:${product}:${index}`
}

const clamp = (value: number, min: number, max: number) => {
    'worklet'
    return Math.min(Math.max(value, min), max)
}

const reorderItems = <T,>(items: T[], fromIndex: number, toIndex: number) => {
    const nextItems = [...items]
    const [movedItem] = nextItems.splice(fromIndex, 1)
    nextItems.splice(toIndex, 0, movedItem)
    return nextItems
}

const CHINESE_NAME_MAX_WIDTH = 7

const getCharacterDisplayWidth = (character: string) => {
    const codePoint = character.codePointAt(0) ?? 0

    if (
        (codePoint >= 0x1100 && codePoint <= 0x11ff) ||
        (codePoint >= 0x2e80 && codePoint <= 0xa4cf) ||
        (codePoint >= 0xac00 && codePoint <= 0xd7a3) ||
        (codePoint >= 0xf900 && codePoint <= 0xfaff) ||
        (codePoint >= 0xfe10 && codePoint <= 0xfe19) ||
        (codePoint >= 0xfe30 && codePoint <= 0xfe6f) ||
        (codePoint >= 0xff00 && codePoint <= 0xff60) ||
        (codePoint >= 0xffe0 && codePoint <= 0xffe6)
    ) {
        return 1
    }

    return 0.5
}

const truncateByChineseCharacterWidth = (
    value: string | null | undefined,
    maxWidth = CHINESE_NAME_MAX_WIDTH,
) => {
    if (!value) return value

    let width = 0
    let result = ''

    for (const character of Array.from(value)) {
        const nextWidth = width + getCharacterDisplayWidth(character)

        if (nextWidth > maxWidth) {
            return `${result}...`
        }

        width = nextWidth
        result += character
    }

    return value
}

type OpenFavoritePopover = {
    key: string
    item: MarketRowItem
    isFavorite: boolean
    top: number
    left: number
} | null

const measureInWindow = (
    node: unknown,
    callback: (x: number, y: number, width: number, height: number) => void,
) => {
    const measurableNode = node as
        | {
              measureInWindow?: (
                  callback: (x: number, y: number, width: number, height: number) => void,
              ) => void
          }
        | null
        | undefined

    if (measurableNode?.measureInWindow) {
        measurableNode.measureInWindow(callback)
        return true
    }

    const nativeHandle = findNodeHandle(
        node as React.ComponentClass | React.Component | number | null,
    )
    if (!nativeHandle) return false

    UIManager.measureInWindow(nativeHandle, callback)
    return true
}

const styles = StyleSheet.create({
    sortArrowContainer: {
        marginLeft: scaleUp(4),
    },
    sortArrowText: {
        fontSize: scaleUpFont(11),
        lineHeight: scaleUpFont(11),
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        height: MARKET_ROW_HEIGHT,
        paddingVertical: scaleUpVertical(7),
        position: 'relative',
    },
    iconWrapper: {
        width: scaleUp(32),
        height: scaleUp(32),
        marginRight: scaleUp(8),
        borderRadius: scaleUp(999),
        overflow: 'visible',
    },
    symbolContainer: {
        flex: 1,
        paddingRight: scaleUp(14),
    },
    symbolRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    symbolNameRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'center',
    },
    symbolText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    symbolText12: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
    },
    contractTag: {
        marginLeft: scaleUp(5),
        paddingHorizontal: scaleUp(5),
        borderRadius: scaleUp(5),
    },
    contractTagText: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
    },
    priceText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    changeBadge: {
        minWidth: scaleUp(74),
        marginLeft: scaleUp(20),
        borderRadius: scaleUp(5),
        paddingVertical: scaleUpVertical(5),
    },
    changeText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    headerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: scaleUpVertical(10),
    },
    headerText: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
    },
    headerName: {
        flex: 1,
    },
    headerPrice: {
        width: scaleUp(108),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    headerChange: {
        width: scaleUp(90),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    statusContainer: {
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        gap: scaleUpVertical(10),
        paddingVertical: scaleUpVertical(36),
    },
    errorTitle: {
        fontSize: scaleUpFont(17),
        lineHeight: scaleUpFont(24),
    },
    errorDesc: {
        fontSize: scaleUpFont(13),
        lineHeight: scaleUpFont(19),
    },
    emptyContainer: {
        paddingVertical: scaleUpVertical(36),
    },
    emptyText: {
        fontSize: scaleUpFont(15),
        lineHeight: scaleUpFont(22),
    },
    noDataText: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(19),
    },
    noDataText2: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
        width: scaleUp(200),
    },
    moreButton: {
        height: proportionalVerticalScale(40),
        paddingHorizontal: scaleUp(32),
        marginTop: scaleUp(20),
    },
    moreButtonText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
    },
    favoriteModalBackdrop: {
        ...StyleSheet.absoluteFillObject,
    },
    favoritePopover: {
        position: 'absolute',
        width: FAVORITE_POPOVER_WIDTH,
        minHeight: FAVORITE_POPOVER_HEIGHT,
        zIndex: 100,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: scaleUp(8),
        backgroundColor: FAVORITE_POPOVER_BACKGROUND,
        // paddingHorizontal: scaleUp(12),
        paddingVertical: scaleUpVertical(9),
    },
    favoritePopoverArrow: {
        position: 'absolute',
        bottom: scaleUpVertical(-5),
        left: '50%',
        width: scaleUp(10),
        height: scaleUp(10),
        marginLeft: scaleUp(-5),
        backgroundColor: FAVORITE_POPOVER_BACKGROUND,
        transform: [{ rotate: '45deg' }],
    },
    favoritePopoverText: {
        marginLeft: scaleUp(8),
        fontSize: scaleUpFont(13),
        lineHeight: scaleUpFont(18),
    },
    activeDragRow: {
        opacity: 1,
        elevation: 8,
        shadowColor: '#F8F8F8',
        shadowOffset: { width: 0, height: scaleUpVertical(4) },
        shadowOpacity: 0.16,
        // shadowRadius: scaleUp(8),
    },
    sortableRowShell: {
        borderRadius: scaleUp(8),
    },
})

const MarketRow = memo(function MarketRow({
    item,
    index,
    activeCategoryKey,
    language,
    shouldDisableItemPress,
    shouldSuppressItemPress,
    onOpenPopover,
    isDragging,
    disableFavoriteLongPress,
    favoriteLongPressDelay = 260,
}: {
    item: MarketRowItem
    index: number
    activeCategoryKey?: string
    language: string
    shouldDisableItemPress?: () => boolean
    shouldSuppressItemPress?: () => boolean
    onOpenPopover: (item: MarketRowItem, isFavorite: boolean, index: number) => void
    isDragging?: boolean
    disableFavoriteLongPress?: boolean
    favoriteLongPressDelay?: number
}) {
    const suppressPressRef = useRef(false)
    const isFavorite = getItemFavoriteValue(item)
    const price = Number(item.price ?? item.lastPrice ?? 0)
    const todaysChangePerc = Number(item.todaysChangePerc ?? item.changePct ?? 0)
    const isUp = todaysChangePerc > 0
    const isFlat = todaysChangePerc === 0
    const hideContractTag =
        activeCategoryKey === 'rwa_futures' || activeCategoryKey === 'crypto_futures'
    const nameZhDisplay = truncateByChineseCharacterWidth(item.nameZh)
    // const displaySymbol =
    //     item.product === 1 && language === 'zh' && nameZhDisplay
    //         ?
    //         nameZhDisplay
    //         : activeCategoryKey === 'crypto'
    //           ? item.symbol.replace(/USDT$/i, '')
    //           : item.symbol
    const displaySymbol =
        activeCategoryKey === 'crypto' ? item.symbol.replace(/USDT$/i, '') : item.symbol
    const badgeClass = isFlat ? 'bg-[#A3A3A3]' : isUp ? 'bg-[#00C805]' : 'bg-[#FF5000]'

    const priceText = `$${price}`
    const changeText = `${todaysChangePerc > 0 ? '+' : ''}${truncateDecimals2(todaysChangePerc, 2)}%`
    const handleLongPress = useCallback(() => {
        if (disableFavoriteLongPress) return
        if (shouldDisableItemPress?.()) return

        onOpenPopover(item, isFavorite, index)
    }, [disableFavoriteLongPress, index, isFavorite, item, onOpenPopover, shouldDisableItemPress])

    return (
        <View style={isDragging ? styles.activeDragRow : undefined}>
            <Pressable
                style={styles.row}
                delayLongPress={favoriteLongPressDelay}
                onLongPress={handleLongPress}
                onPress={() => {
                    if (shouldSuppressItemPress?.()) return
                    if (suppressPressRef.current) {
                        suppressPressRef.current = false
                        return
                    }
                    if (shouldDisableItemPress?.()) return
                    if (activeCategoryKey === 'crypto') return
                    if (item.product === 1) {
                        navigation.navigate('Stonks100ChartDetailsV2', item)
                    } else {
                        navigation.navigate('ContractDetails', { symbol: item.symbol })
                    }
                }}
            >
                <View
                    className="items-center justify-center bg-[--color-background-primary100]"
                    style={styles.iconWrapper}
                >
                    <Blurred3DBadge
                        src={item.icon}
                        symbol={item.symbol}
                        product={item.product}
                        containerSize={scaleUp(30)}
                        size={scaleUp(22)}
                    />
                </View>

                <View style={styles.symbolContainer}>
                    <View style={styles.symbolRow}>
                        {item.product !== 1 && (
                            <AppText
                                style={styles.symbolText}
                                className="font-medium text-[--color-text]"
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {displaySymbol}
                            </AppText>
                        )}
                        {item.product === 1 && language !== 'zh' && (
                            <View className="flex flex-row items-center justify-center">
                                <AppText
                                    style={styles.symbolText}
                                    className="font-medium text-[--color-text]"
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    {displaySymbol}.M
                                </AppText>
                                <AppText
                                    style={styles.contractTagText}
                                    className="text-center font-[500] ml-1 text-[--color-text-subtle]"
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    / USDT
                                </AppText>
                            </View>
                        )}
                        {item.product === 1 && language === 'zh' && (
                            <View className="flex flex-col justify-start gap-1">
                                <View style={styles.symbolNameRow}>
                                    <AppText
                                        style={styles.symbolText}
                                        className="font-medium text-[--color-text]"
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {nameZhDisplay}
                                    </AppText>
                                    <AppText
                                        style={styles.contractTagText}
                                        className="text-center font-[500] ml-1 text-[--color-text-subtle]"
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        / USDT
                                    </AppText>
                                </View>
                                <View className="flex flex-row items-start justify-start">
                                    <AppText
                                        style={styles.symbolText12}
                                        className="font-medium text-[--color-text-subtle]"
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {displaySymbol}.M
                                    </AppText>
                                </View>
                            </View>
                        )}
                        {item.product === 3 && activeCategoryKey === 'crypto' && (
                            <AppText
                                style={styles.contractTagText}
                                className="text-center font-[500] ml-1 text-[--color-text-subtle]"
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                / USDT
                            </AppText>
                        )}
                        {item.product === 3 && activeCategoryKey === 'all' && (
                            <View
                                style={[
                                    styles.contractTag,
                                    { backgroundColor: 'rgba(254, 174, 43, 0.16)' },
                                ]}
                            >
                                <AppText
                                    style={styles.contractTagText}
                                    className="text-center font-[400] text-[#EC980E]"
                                    fontFamily="regular"
                                >
                                    {t('trade_pricelist_subtab_perpetual')}
                                </AppText>
                            </View>
                        )}
                        {item.product === 2 && (
                            <View className="flex flex-row items-center justify-center">
                                <AppText
                                    style={styles.symbolText}
                                    className="font-medium text-[--color-text]"
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    USDT
                                </AppText>
                                <View
                                    style={[
                                        styles.contractTag,
                                        { backgroundColor: 'rgba(254, 174, 43, 0.16)' },
                                    ]}
                                >
                                    <AppText
                                        style={styles.contractTagText}
                                        className="text-center font-[400] text-[#EC980E]"
                                        fontFamily="regular"
                                    >
                                        {t('trade_pricelist_subtab_perpetual')}
                                    </AppText>
                                </View>
                            </View>
                        )}
                        {item.product === 3 && activeCategoryKey === 'crypto_futures' && (
                            <View
                                style={[
                                    styles.contractTag,
                                    { backgroundColor: 'rgba(254, 174, 43, 0.16)' },
                                ]}
                            >
                                <AppText
                                    style={styles.contractTagText}
                                    className="text-center font-[400] text-[#EC980E]"
                                    fontFamily="regular"
                                >
                                    {t('trade_pricelist_subtab_perpetual')}
                                </AppText>
                            </View>
                        )}
                    </View>
                </View>

                <AppText
                    style={styles.priceText}
                    className="text-right font-medium text-[--color-text]"
                    fontFamily="medium"
                    useFontForAllLanguages
                >
                    {priceText}
                </AppText>

                <View className={`items-center ${badgeClass}`} style={styles.changeBadge}>
                    <AppText
                        style={styles.changeText}
                        className="font-[500] text-[--bg-color]"
                        fontFamily="medium"
                        useFontForAllLanguages
                    >
                        {changeText}
                    </AppText>
                </View>
            </Pressable>
        </View>
    )
})

const SortableMarketRow = memo(function SortableMarketRow({
    item,
    index,
    itemCount,
    activeCategoryKey,
    language,
    shouldDisableItemPress,
    shouldSuppressItemPress,
    onOpenPopover,
    onDragStart,
    onDragMove,
    onDragEnd,
    onDragCancel,
    activeIndex,
    targetIndex,
    dragTranslateY,
    activeBackgroundColor,
}: {
    item: MarketRowItem
    index: number
    itemCount: number
    activeCategoryKey?: string
    language: string
    shouldDisableItemPress?: () => boolean
    shouldSuppressItemPress?: () => boolean
    onOpenPopover: (item: MarketRowItem, isFavorite: boolean, index: number) => void
    onDragStart: (item: MarketRowItem, index: number) => void
    onDragMove: () => void
    onDragEnd: (fromIndex: number, toIndex: number) => void
    onDragCancel: () => void
    activeIndex: SharedValue<number>
    targetIndex: SharedValue<number>
    dragTranslateY: SharedValue<number>
    activeBackgroundColor: string
}) {
    const hasMoved = useSharedValue(false)
    const lastHapticTargetIndex = useSharedValue(-1)
    const panGesture = useMemo(
        () =>
            Gesture.Pan()
                .activateAfterLongPress(DRAG_SORT_LONG_PRESS_DELAY_MS)
                .onStart(() => {
                    hasMoved.value = false
                    lastHapticTargetIndex.value = index
                    activeIndex.value = index
                    targetIndex.value = index
                    dragTranslateY.value = 0
                    runOnJS(triggerDragReadyHaptic)()
                    runOnJS(onDragStart)(item, index)
                })
                .onUpdate((event) => {
                    dragTranslateY.value = event.translationY

                    if (!hasMoved.value && Math.abs(event.translationY) > DRAG_MOVE_THRESHOLD) {
                        hasMoved.value = true
                        runOnJS(onDragMove)()
                    }

                    const nextIndex = clamp(
                        index + Math.round(event.translationY / MARKET_ROW_HEIGHT),
                        0,
                        itemCount - 1,
                    )

                    if (
                        nextIndex !== targetIndex.value &&
                        nextIndex !== lastHapticTargetIndex.value
                    ) {
                        lastHapticTargetIndex.value = nextIndex
                        runOnJS(triggerDragMoveHaptic)()
                    }

                    targetIndex.value = nextIndex
                })
                .onEnd(() => {
                    const fromIndex = index
                    const toIndex = targetIndex.value

                    if (hasMoved.value) {
                        runOnJS(onDragEnd)(fromIndex, toIndex)
                    } else {
                        runOnJS(onDragCancel)()
                    }

                    activeIndex.value = -1
                    targetIndex.value = -1
                    dragTranslateY.value = 0
                    hasMoved.value = false
                    lastHapticTargetIndex.value = -1
                })
                .onFinalize(() => {
                    if (activeIndex.value === index) {
                        runOnJS(onDragCancel)()
                        activeIndex.value = -1
                        targetIndex.value = -1
                        dragTranslateY.value = 0
                        hasMoved.value = false
                        lastHapticTargetIndex.value = -1
                    }
                }),
        [
            activeIndex,
            dragTranslateY,
            hasMoved,
            index,
            item,
            itemCount,
            lastHapticTargetIndex,
            onDragCancel,
            onDragEnd,
            onDragMove,
            onDragStart,
            targetIndex,
        ],
    )

    const animatedStyle = useAnimatedStyle(() => {
        const fromIndex = activeIndex.value
        const toIndex = targetIndex.value

        if (fromIndex < 0) {
            return {
                zIndex: 0,
                elevation: 0,
                backgroundColor: 'transparent',
                borderWidth: 0,
                shadowOpacity: 0,
                transform: [{ translateY: withTiming(0, { duration: 120 }) }],
            }
        }

        if (fromIndex === index) {
            return {
                zIndex: 20,
                elevation: 10,
                backgroundColor: activeBackgroundColor,
                // borderWidth: 1,
                // borderColor: 'rgba(255, 255, 255, 0.08)',
                shadowColor: 'rgba(255, 255, 255, 0.1)',
                shadowOffset: { width: 0, height: DRAG_ACTIVE_SHADOW_OFFSET_Y },
                shadowOpacity: 0.2,
                shadowRadius: DRAG_ACTIVE_SHADOW_RADIUS,
                transform: [{ translateY: dragTranslateY.value }],
            }
        }

        let offset = 0
        if (index > fromIndex && index <= toIndex) {
            offset = -MARKET_ROW_HEIGHT
        } else if (index < fromIndex && index >= toIndex) {
            offset = MARKET_ROW_HEIGHT
        }

        return {
            zIndex: 0,
            elevation: 0,
            backgroundColor: 'transparent',
            borderWidth: 0,
            shadowOpacity: 0,
            transform: [{ translateY: withTiming(offset, { duration: 120 }) }],
        }
    }, [activeBackgroundColor, index])

    return (
        <GestureDetector gesture={panGesture}>
            <Animated.View style={[styles.sortableRowShell, animatedStyle]}>
                <MarketRow
                    item={item}
                    index={index}
                    activeCategoryKey={activeCategoryKey}
                    language={language}
                    shouldDisableItemPress={shouldDisableItemPress}
                    shouldSuppressItemPress={shouldSuppressItemPress}
                    onOpenPopover={onOpenPopover}
                    isDragging={false}
                    disableFavoriteLongPress
                    favoriteLongPressDelay={FAVORITE_LONG_PRESS_DELAY_MS}
                />
            </Animated.View>
        </GestureDetector>
    )
})

function MarketListHeader({
    showHeader,
    sortState,
    onPressSortPrice,
    onPressSortChange,
}: {
    showHeader: boolean
    sortState: SortState
    onPressSortPrice?: () => void
    onPressSortChange?: () => void
}) {
    if (!showHeader) return null

    const priceSortValue = sortState.field === 'lastPrice' ? (sortState.order ?? 'none') : 'none'
    const changeSortValue = sortState.field === 'changePct' ? (sortState.order ?? 'none') : 'none'

    return (
        <View style={styles.headerContainer}>
            <AppText
                style={[styles.headerText, styles.headerName]}
                className="text-[--color-text-subtle]"
                fontFamily="regular"
            >
                {t('swaptrade_market_item_name')}
            </AppText>

            <View style={styles.headerPrice}>
                <SortToggle
                    label={t('stonks_latest_price')}
                    value={priceSortValue}
                    onChange={() => onPressSortPrice?.()}
                    textStyle={styles.headerText}
                    containerStyle={undefined}
                />
            </View>

            <View style={styles.headerChange}>
                <SortToggle
                    label={t('market_today_change')}
                    value={changeSortValue}
                    onChange={() => onPressSortChange?.()}
                    textStyle={styles.headerText}
                    containerStyle={undefined}
                />
            </View>
        </View>
    )
}

export default function MarketList({
    scrollEnabled = true,
    items,
    loading,
    error,
    hasRequested = true,
    limit,
    showHeader = true,
    sortState = { field: null, order: null },
    onPressSortPrice,
    onPressSortChange,
    emptyText = 'No data',
    contentContainerStyle,
    activeCategoryKey,
    onPressMore,
    showEmptyActionButton = false,
    shouldDisableItemPress,
    isFavoritesList = false,
    dragSortEnabled = false,
    onDragSortEnd,
}: Props) {
    const { i18n } = useTranslation()
    const dispatch = useDispatch<AppDispatch>()
    const { theme } = useSelector((state: any) => state.user)
    const { requireLogin } = useRequireLogin()
    const toast = useToast() as ToastInstance | null
    const rootRef = useRef<View>(null)
    const listLayerRef = useRef<View>(null)
    const listLayerHandleRef = useRef<number | null>(null)
    const flatListRef = useRef<FlatList<MarketRowItem>>(null)
    const listTopRef = useRef(0)
    const scrollYRef = useRef(0)
    const headerHeightRef = useRef(0)
    const suppressNextPressRef = useRef(false)
    const favoriteLongPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const activeDragIndex = useSharedValue(-1)
    const targetDragIndex = useSharedValue(-1)
    const dragTranslateY = useSharedValue(0)
    const [openFavoritePopover, setOpenFavoritePopover] = useState<OpenFavoritePopover>(null)
    const [hiddenFavoriteKeys, setHiddenFavoriteKeys] = useState<Record<string, boolean>>({})
    const [isDragSorting, setIsDragSorting] = useState(false)
    const currentLanguage = i18n.resolvedLanguage ?? i18n.language
    const dragActiveBackgroundColor =
        jsTheme[theme === 'dark' ? 'dark' : 'light']?.colorBgRh ?? jsTheme.light.colorBgRh
    const closeFavoritePopover = useCallback(() => {
        setOpenFavoritePopover(null)
    }, [])

    const clearFavoriteLongPressTimer = useCallback(() => {
        if (!favoriteLongPressTimerRef.current) return

        clearTimeout(favoriteLongPressTimerRef.current)
        favoriteLongPressTimerRef.current = null
    }, [])

    const getItemKey = useCallback((item: MarketRowItem) => {
        const product = getFavoriteProduct(item)
        return `${item.symbol}:${product ?? ''}`
    }, [])

    const openFavoritePopoverAtItem = useCallback(
        (item: MarketRowItem, isFavorite: boolean, index: number) => {
            const screenWidth = Dimensions.get('window').width
            const left = screenWidth / 2 - FAVORITE_POPOVER_WIDTH / 2

            const openWithListTop = (listTop: number) => {
                listTopRef.current = listTop
                const rowTop = listTop + index * MARKET_ROW_HEIGHT - scrollYRef.current
                const anchorTop =
                    rowTop +
                    (Platform.OS === 'android' ? FAVORITE_POPOVER_ANDROID_ANCHOR_OFFSET : 0)
                const top = Math.max(
                    scaleUpVertical(8),
                    anchorTop - FAVORITE_POPOVER_HEIGHT - FAVORITE_POPOVER_GAP,
                )

                console.log('[favoritePopover computed position]', {
                    symbol: item.symbol,
                    product: item.product,
                    index,
                    listTop,
                    headerHeight: headerHeightRef.current,
                    scrollY: scrollYRef.current,
                    rowTop,
                    anchorTop,
                    top,
                    left,
                })

                setOpenFavoritePopover({
                    key: getItemKey(item),
                    item,
                    isFavorite,
                    top,
                    left,
                })
            }

            const node = listLayerRef.current ?? listLayerHandleRef.current
            if (
                !measureInWindow(node, (_x, y) => {
                    openWithListTop(y)
                })
            ) {
                console.log('[favoritePopover measure fallback]', {
                    symbol: item.symbol,
                    product: item.product,
                    index,
                    listTop: listTopRef.current,
                })
                openWithListTop(listTopRef.current)
            }
        },
        [getItemKey],
    )

    const openFavoritePopoverFromDragIdle = useCallback(
        (item: MarketRowItem, index: number) => {
            clearFavoriteLongPressTimer()
            suppressNextPressRef.current = true
            setIsDragSorting(false)

            if (shouldDisableItemPress?.()) return
            openFavoritePopoverAtItem(item, getItemFavoriteValue(item), index)
        },
        [clearFavoriteLongPressTimer, openFavoritePopoverAtItem, shouldDisableItemPress],
    )

    const displayItems = useMemo(
        () =>
            isFavoritesList ? items.filter((item) => !hiddenFavoriteKeys[getItemKey(item)]) : items,
        [getItemKey, hiddenFavoriteKeys, isFavoritesList, items],
    )
    const renderedItems = displayItems

    const handleDragSortStart = useCallback(
        (item: MarketRowItem, index: number) => {
            closeFavoritePopover()
            clearFavoriteLongPressTimer()
            suppressNextPressRef.current = true
            setIsDragSorting(true)

            favoriteLongPressTimerRef.current = setTimeout(() => {
                openFavoritePopoverFromDragIdle(item, index)
            }, FAVORITE_LONG_PRESS_DELAY_MS - DRAG_SORT_LONG_PRESS_DELAY_MS)
        },
        [clearFavoriteLongPressTimer, closeFavoritePopover, openFavoritePopoverFromDragIdle],
    )

    const handleDragSortMove = useCallback(() => {
        clearFavoriteLongPressTimer()
    }, [clearFavoriteLongPressTimer])

    const handleDragSortCancel = useCallback(() => {
        clearFavoriteLongPressTimer()
        setIsDragSorting(false)
    }, [clearFavoriteLongPressTimer])

    const handleDragSortEnd = useCallback(
        (fromIndex: number, toIndex: number) => {
            clearFavoriteLongPressTimer()
            setIsDragSorting(false)

            if (fromIndex === toIndex) return

            const nextItems = reorderItems(renderedItems, fromIndex, toIndex)
            onDragSortEnd?.(nextItems)
        },
        [clearFavoriteLongPressTimer, onDragSortEnd, renderedItems],
    )

    const shouldSuppressRowPress = useCallback(() => {
        if (!suppressNextPressRef.current) return false

        suppressNextPressRef.current = false
        return true
    }, [])

    useEffect(() => clearFavoriteLongPressTimer, [clearFavoriteLongPressTimer])

    const handleListScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
        scrollYRef.current = event.nativeEvent.contentOffset.y
    }, [])

    const setListLayerRef = useCallback((node: View | null) => {
        listLayerRef.current = node
        listLayerHandleRef.current = node ? findNodeHandle(node) : null
    }, [])

    const updateListTop = useCallback((event: LayoutChangeEvent) => {
        const target = (event.nativeEvent as { target?: number }).target ?? null
        listLayerHandleRef.current = target
        console.log('[updateListTop called]', {
            ref: listLayerRef.current,
            target,
        })

        requestAnimationFrame(() => {
            const node = listLayerRef.current ?? listLayerHandleRef.current
            const measured = measureInWindow(node, (_x, y) => {
                listTopRef.current = y
                console.log('[updateListTop measured]', y)
            })

            console.log('[updateListTop measured result]', measured)
        })
    }, [])

    const handleFavoritePopoverPress = useCallback(
        (event: GestureResponderEvent) => {
            event.stopPropagation()

            const popover = openFavoritePopover
            if (!popover?.item.symbol) return

            closeFavoritePopover()

            requireLogin(
                async () => {
                    const nextFavorite = !popover.isFavorite
                    dispatch(
                        updateMarketFavoriteStatus({
                            symbol: popover.item.symbol,
                            product: getFavoriteProduct(popover.item),
                            isFavorite: nextFavorite,
                        }),
                    )
                    dispatch(bumpFavoriteSilentRefreshVersion())

                    if (popover.isFavorite) {
                        if (!isFavoritesList) {
                            dispatch(bumpFavoritesVersion())
                        }

                        dispatch(removeFavoriteSymbol(popover.item.symbol))

                        if (isFavoritesList) {
                            setHiddenFavoriteKeys((prev) => ({
                                ...prev,
                                [popover.key]: true,
                            }))
                        }

                        await favoriteDelete({
                            symbol: popover.item.symbol,
                            type: getFavoriteType(popover.item),
                            silent: true,
                        })
                        toast?.show?.({
                            message: t('trade_tutorials_tooltips_remove_from_favorites'),
                            duration: 2000,
                            position: 'center',
                            offset: -20,
                            type: 'success',
                        })
                    } else {
                        dispatch(bumpFavoritesVersion())
                        dispatch(addFavoriteSymbols([popover.item.symbol]))

                        await favoriteAdd({
                            symbol: popover.item.symbol,
                            type: getFavoriteType(popover.item),
                            silent: true,
                        })
                        toast?.show?.({
                            message: t('stonks_add_to_favorites'),
                            duration: 2000,
                            position: 'center',
                            offset: -20,
                            type: 'success',
                        })
                    }
                },
                { stack: 'Market' },
            )
        },
        [closeFavoritePopover, dispatch, isFavoritesList, openFavoritePopover, requireLogin, toast],
    )
    const renderItem: ListRenderItem<MarketRowItem> = ({ item, index }) => {
        if (dragSortEnabled) {
            return (
                <SortableMarketRow
                    item={item}
                    index={index}
                    itemCount={renderedItems.length}
                    activeCategoryKey={activeCategoryKey}
                    language={currentLanguage}
                    shouldDisableItemPress={shouldDisableItemPress}
                    shouldSuppressItemPress={shouldSuppressRowPress}
                    onOpenPopover={openFavoritePopoverAtItem}
                    onDragStart={handleDragSortStart}
                    onDragMove={handleDragSortMove}
                    onDragEnd={handleDragSortEnd}
                    onDragCancel={handleDragSortCancel}
                    activeIndex={activeDragIndex}
                    targetIndex={targetDragIndex}
                    dragTranslateY={dragTranslateY}
                    activeBackgroundColor={dragActiveBackgroundColor}
                />
            )
        }

        return (
            <MarketRow
                item={item}
                index={index}
                activeCategoryKey={activeCategoryKey}
                language={currentLanguage}
                shouldDisableItemPress={shouldDisableItemPress}
                shouldSuppressItemPress={shouldSuppressRowPress}
                onOpenPopover={openFavoritePopoverAtItem}
            />
        )
    }

    const shouldShowInitialLoading = !hasRequested && !error && renderedItems.length === 0
    const header = (
        <View
            onLayout={(event) => {
                headerHeightRef.current = event.nativeEvent.layout.height
            }}
        >
            <MarketListHeader
                showHeader={showHeader}
                sortState={sortState}
                onPressSortPrice={onPressSortPrice}
                onPressSortChange={onPressSortChange}
            />
        </View>
    )

    if ((loading && renderedItems.length === 0) || shouldShowInitialLoading) {
        return (
            <View className="flex-1">
                {header}
                <MarketSkeletonList rows={typeof limit === 'number' ? limit : 7} />
            </View>
        )
    }

    if (error && renderedItems.length === 0) {
        return (
            <View className="flex-1">
                {header}
                <View style={styles.statusContainer}>
                    <NetworkError size={scaleUp(112)} />
                    <AppText
                        style={styles.errorTitle}
                        className="text-center text-[--color-text]"
                        fontFamily="regular"
                    >
                        {t('market_list_error_title')}
                    </AppText>
                    <AppText
                        style={styles.errorDesc}
                        className="text-center text-[--color-text-subtle]"
                        fontFamily="regular"
                    >
                        {t('market_list_error_network_retry')}
                    </AppText>
                </View>
            </View>
        )
    }

    if (!renderedItems.length) {
        return (
            <View className="flex-col items-center justify-center flex-1 py-6">
                <NoDataIcon size={96} fill={''} />
                <AppText
                    className="text-[16px] font-[400] text-center text-[--color-text] mt-[20px]"
                    style={styles.noDataText}
                    fontFamily="regular"
                >
                    {t('market_empty_title')}
                </AppText>
                <AppText
                    className="text-[12px] font-[400] text-center  text-[--color-text-subtle] mt-[8px]"
                    style={styles.noDataText2}
                    fontFamily="regular"
                >
                    {t('market_empty_no_pairs')}
                </AppText>
                {showEmptyActionButton ? (
                    <AppButton
                        className="rounded-full"
                        style={styles.moreButton}
                        textStyle={styles.moreButtonText}
                        onPress={onPressMore}
                        type="gray"
                    >
                        {t('market_empty_add_to_favorites')}
                    </AppButton>
                ) : null}
            </View>
        )
    }

    return (
        <View ref={rootRef} collapsable={false} className="flex-1">
            {header}
            {scrollEnabled ? (
                <View
                    ref={setListLayerRef}
                    collapsable={false}
                    className="flex-1"
                    onLayout={updateListTop}
                >
                    <FlatList
                        ref={flatListRef}
                        data={renderedItems}
                        keyExtractor={getMarketListItemKey}
                        renderItem={renderItem}
                        extraData={`${currentLanguage}:${dragSortEnabled}:${isDragSorting}`}
                        onScrollBeginDrag={closeFavoritePopover}
                        onScroll={handleListScroll}
                        scrollEnabled={!isDragSorting}
                        scrollEventThrottle={16}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={contentContainerStyle}
                        removeClippedSubviews={false}
                        initialNumToRender={12}
                        maxToRenderPerBatch={10}
                        windowSize={10}
                        updateCellsBatchingPeriod={50}
                    />
                </View>
            ) : (
                <View
                    ref={setListLayerRef}
                    collapsable={false}
                    onLayout={updateListTop}
                    style={contentContainerStyle}
                >
                    {renderedItems.map((item, index) =>
                        dragSortEnabled ? (
                            <SortableMarketRow
                                key={getMarketListItemKey(item, index)}
                                item={item}
                                index={index}
                                itemCount={renderedItems.length}
                                activeCategoryKey={activeCategoryKey}
                                language={currentLanguage}
                                shouldDisableItemPress={shouldDisableItemPress}
                                shouldSuppressItemPress={shouldSuppressRowPress}
                                onOpenPopover={openFavoritePopoverAtItem}
                                onDragStart={handleDragSortStart}
                                onDragMove={handleDragSortMove}
                                onDragEnd={handleDragSortEnd}
                                onDragCancel={handleDragSortCancel}
                                activeIndex={activeDragIndex}
                                targetIndex={targetDragIndex}
                                dragTranslateY={dragTranslateY}
                                activeBackgroundColor={dragActiveBackgroundColor}
                            />
                        ) : (
                            <MarketRow
                                key={getMarketListItemKey(item, index)}
                                item={item}
                                index={index}
                                activeCategoryKey={activeCategoryKey}
                                language={currentLanguage}
                                shouldDisableItemPress={shouldDisableItemPress}
                                shouldSuppressItemPress={shouldSuppressRowPress}
                                onOpenPopover={openFavoritePopoverAtItem}
                            />
                        ),
                    )}
                </View>
            )}
            <Modal
                visible={!!openFavoritePopover}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={closeFavoritePopover}
            >
                <Pressable style={styles.favoriteModalBackdrop} onPress={closeFavoritePopover}>
                    {openFavoritePopover ? (
                        <Pressable
                            style={[
                                styles.favoritePopover,
                                {
                                    top: openFavoritePopover.top,
                                    left: openFavoritePopover.left,
                                },
                            ]}
                            onPress={handleFavoritePopoverPress}
                        >
                            <View style={styles.favoritePopoverArrow} />
                            <FavoriteIcon
                                isCheck={openFavoritePopover.isFavorite}
                                fillColor={
                                    openFavoritePopover.isFavorite
                                        ? FAVORITE_ICON_ACTIVE_COLOR
                                        : FAVORITE_POPOVER_BACKGROUND
                                }
                                borderColor={
                                    openFavoritePopover.isFavorite
                                        ? FAVORITE_ICON_ACTIVE_COLOR
                                        : '#FFFFFF'
                                }
                            />
                        </Pressable>
                    ) : null}
                </Pressable>
            </Modal>
        </View>
    )
}
