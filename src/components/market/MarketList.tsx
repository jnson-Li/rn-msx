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
    ScrollView,
    StyleSheet,
    UIManager,
    View,
} from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, {
    runOnJS,
    runOnUI,
    type SharedValue,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated'
import type { MarketRowItem, SortState } from '@/types/market'
import MarketSkeletonList from './MarketSkeletonList'
import { t } from 'i18next'
import { useTranslation } from 'react-i18next'
import { formatNumberWithCommasFixed2, truncateDecimals2 } from '@/utils/utils'
import {
    isMiniTickerDashPlaceholder,
    MINI_TICKER_DASH,
} from '@/features/market/realtime/miniTickerUtils'
import { formatMarketCryptoSpotBaseSymbol } from '@/utils/marketCryptoSpotSymbol'
import {
    getMarketRowPrimarySymbol,
    getMarketRowSubtitle,
    shouldShowMarketRowPerpetualTag,
    shouldShowMarketRowUsdtSuffix,
    usesMarketRowStackedSymbolLayout,
} from '@/utils/marketRowSymbolDisplay'
import Blurred3DBadge from '../Blurred3DImage'
import navigation from '@/navigation/navigation'
import NetworkError from '@/assets/icon/NetworkError'
import AppButton from '../AppButton'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { buildContractDetailsRouteParams } from '@/features/trade/shared/utils/contractDetailsRoute'
import {
    isItemCryptoContractCategory,
    isItemCryptoSpotCategory,
    navigateCryptoDigitalItem,
} from '@/utils/cryptoDigitalItemNav'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import AppText from '@/components/AppText'
import OpeningCountdown from '@/components/OpeningCountdown'
import {
    ListOpeningCountdownProvider,
    useEnqueueOpeningCountdownOnExpire,
    useListOpeningCountdownContext,
} from '@/features/opening-countdown'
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
import NativeSortableScrollView from 'msx-native-sortable-scroll'

interface Props {
    scrollEnabled?: boolean
    items: MarketRowItem[]
    quoteMap?: Record<string, Partial<MarketRowItem>>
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
    /** 行情主 Tab：favorites / spot / futures；用于 status 接口 type 映射 */
    mainTabKey?: string
    activeCategoryKey?: string
    sortUnlockKey?: string
    onPressMore?: () => void
    onRetry?: () => void
    showEmptyActionButton?: boolean
    shouldDisableItemPress?: () => boolean
    isFavoritesList?: boolean
    dragSortEnabled?: boolean
    useNativeFavoriteDragSort?: boolean
    preserveVisualOrderOnDragEnd?: boolean
    onDragSortingChange?: (sorting: boolean) => void
    onDragSortEnd?: (items: MarketRowItem[]) => void | Promise<void>
    /** 为 false 时暂停开盘 status 轮询（默认仍会随页面失焦自动暂停） */
    openingCountdownEnabled?: boolean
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

type NativeSortableScrollDragEvent = {
    nativeEvent: {
        fromIndex: number
        toIndex: number
        order: string[]
        scrollY: number
    }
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
const DRAG_SORT_LONG_PRESS_DELAY_MS = 300
const FAVORITE_LONG_PRESS_DELAY_MS = 1000
const DRAG_MOVE_THRESHOLD = 4
const DRAG_AUTO_SCROLL_EDGE_DISTANCE = scaleUpVertical(72)
const DRAG_AUTO_SCROLL_STEP = scaleUpVertical(6)
const DRAG_AUTO_SCROLL_FRAME_INTERVAL_MS = 32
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

const getMarketListItemKey = (item: MarketRowItem, _index: number) => {
    const product = getFavoriteProduct(item) ?? ''
    const favId = item.fav_id
    const normalizedFavId = favId === undefined || favId === null || favId === '' ? 'no-fav' : favId

    return `${normalizedFavId}:${item.symbol}:${product}`
}

type PositionMap = Record<string, number>
type DragAutoScrollDebugPayload = {
    rowCenterY: number
    viewportHeight: number
    contentHeight: number
    scrollY: number
    maxScrollY: number
    targetIndex: number
    itemCount: number
}
const getMarketListPositions = (items: MarketRowItem[]) =>
    items.reduce<PositionMap>((positions, item, index) => {
        positions[getMarketListItemKey(item, index)] = index
        return positions
    }, {})

const getMarketListOrderKey = (items: MarketRowItem[]) =>
    items.map((item, index) => getMarketListItemKey(item, index)).join('|')

const getMarketListMembershipKey = (items: MarketRowItem[]) =>
    items
        .map((item, index) => getMarketListItemKey(item, index))
        .sort()
        .join('|')

const clamp = (value: number, min: number, max: number) => {
    'worklet'
    return Math.min(Math.max(value, min), max)
}

const getClampedDragTranslateY = (
    gestureTranslationY: number,
    currentScrollY: number,
    startScrollY: number,
    startPosition: number,
    itemCount: number,
) => {
    'worklet'
    const startTop = startPosition * MARKET_ROW_HEIGHT
    const minTranslateY = -startTop
    const maxTranslateY = (itemCount - 1 - startPosition) * MARKET_ROW_HEIGHT

    return clamp(gestureTranslationY + currentScrollY - startScrollY, minTranslateY, maxTranslateY)
}

const getDragTargetIndex = (translateY: number, startPosition: number, itemCount: number) => {
    'worklet'
    return clamp(startPosition + Math.round(translateY / MARKET_ROW_HEIGHT), 0, itemCount - 1)
}

const getItemsByPositionMap = (items: MarketRowItem[], positions: PositionMap) =>
    [...items].sort((leftItem, rightItem) => {
        const leftPosition = positions[getMarketListItemKey(leftItem, 0)] ?? 0
        const rightPosition = positions[getMarketListItemKey(rightItem, 0)] ?? 0

        return leftPosition - rightPosition
    })

const getItemsByOrderedKeys = (items: MarketRowItem[], orderedKeys: string[]) => {
    const itemMap = new Map(items.map((item, index) => [getMarketListItemKey(item, index), item]))
    const orderedItems = orderedKeys
        .map((key) => itemMap.get(key))
        .filter(Boolean) as MarketRowItem[]

    return orderedItems.length === items.length ? orderedItems : items
}

const getMarketListVisualOrderKey = (items: MarketRowItem[], positions: PositionMap) =>
    getItemsByPositionMap(items, positions)
        .map((item, index) => getMarketListItemKey(item, index))
        .join('|')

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
        paddingHorizontal: scaleUp(16),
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
        alignItems: 'flex-start',
    },
    symbolRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    symbolStack: {
        alignSelf: 'stretch',
        width: '100%',
    },
    symbolNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        alignSelf: 'stretch',
        width: '100%',
    },
    symbolPrimaryText: {
        flexShrink: 1,
        minWidth: 0,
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
        paddingHorizontal: scaleUp(16),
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
        paddingVertical: scaleUpVertical(36),
    },
    errorTitle: {
        marginTop: scaleUp(4),
        fontSize: scaleUpFont(17),
        lineHeight: scaleUpFont(24),
    },
    errorDesc: {
        marginTop: scaleUp(8),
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
        // elevation: 8,
        // shadowColor: '#F8F8F8',
        // shadowOffset: { width: 0, height: scaleUpVertical(4) },
        // shadowOpacity: 0.16,
        // shadowRadius: scaleUp(8),
    },
    sortableRowShell: {
        borderRadius: scaleUp(8),
    },
    headerLayer: {
        zIndex: 0,
        elevation: 0,
    },
    listLayer: {
        zIndex: 0,
        elevation: 0,
        overflow: 'hidden',
    },
})

const MarketRow = memo(function MarketRow({
    item,
    quote,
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
    quote?: Partial<MarketRowItem>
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
    const priceColorConfig = useSelector((state: any) => state.user.priceColorConfig)
    const suppressPressRef = useRef(false)
    const quoteLastPrice = quote?.price ?? quote?.lastPrice
    const countdownCtx = useListOpeningCountdownContext()
    const { showCountdown: showOpeningCountdown, openTime: gateOpenTime } =
        countdownCtx?.getRowCountdownState?.(item) ?? {
            showCountdown: false,
            openTime: undefined,
        }
    useEnqueueOpeningCountdownOnExpire({
        enabled: !!showOpeningCountdown,
        openTime: gateOpenTime,
        item,
        enqueueExpired: countdownCtx?.enqueueExpired,
    })
    const isFavorite = getItemFavoriteValue(item)
    const priceSource = quoteLastPrice ?? item.price ?? item.lastPrice ?? 0
    const changeSource =
        quote?.todaysChangePerc ?? quote?.changePct ?? item.todaysChangePerc ?? item.changePct ?? 0
    const isPriceDash = isMiniTickerDashPlaceholder(priceSource)
    const isChangeDash = isMiniTickerDashPlaceholder(changeSource)
    const price = isPriceDash ? MINI_TICKER_DASH : Number(priceSource)
    const todaysChangePerc = isChangeDash ? MINI_TICKER_DASH : Number(changeSource)
    const isUp = !isChangeDash && Number(todaysChangePerc) > 0
    const isFlat = isChangeDash || Number(todaysChangePerc) === 0
    const displaySymbol =
        activeCategoryKey === 'crypto' ? formatMarketCryptoSpotBaseSymbol(item.symbol) : item.symbol
    const primarySymbol = getMarketRowPrimarySymbol(item, activeCategoryKey)
    const subtitleText = getMarketRowSubtitle(item, language)
    const showUsdtSuffix = shouldShowMarketRowUsdtSuffix(item, activeCategoryKey)
    const showPerpetualTag = shouldShowMarketRowPerpetualTag(item, activeCategoryKey)
    const useStackedSymbolLayout = usesMarketRowStackedSymbolLayout(item, activeCategoryKey)
    const badgeColor = isFlat
        ? '#A3A3A3'
        : isUp
          ? priceColorConfig?.upColor || '#00C805'
          : priceColorConfig?.downColor || '#FF5000'

    const priceText = `$${formatNumberWithCommasFixed2(
        price,
        '--',
        item.product === 1 ? 2 : undefined,
    )}`
    const changeText = isChangeDash
        ? '--%'
        : `${Number(todaysChangePerc) > 0 ? '+' : ''}${truncateDecimals2(todaysChangePerc, 2)}%`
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
                    // 列表门闸已放行（含 WS/info 卸载）时伪造 open_status=1，避免下页闪倒计时
                    const navItem = countdownCtx?.enrichItemForNavigation?.(item) ?? item
                    if (
                        activeCategoryKey === 'crypto' ||
                        (activeCategoryKey !== 'crypto_futures' &&
                            (isItemCryptoContractCategory(navItem) ||
                                isItemCryptoSpotCategory(navItem)))
                    ) {
                        navigateCryptoDigitalItem(navigation, navItem)
                        return
                    }
                    if (navItem.product === 1) {
                        navigation.navigate('Stonks100ChartDetailsV2', navItem)
                    } else {
                        navigation.navigate(
                            'ContractDetails',
                            buildContractDetailsRouteParams({
                                ...navItem,
                                marketCategoryKey: activeCategoryKey,
                            }),
                        )
                    }
                }}
            >
                <View className="items-center justify-center" style={styles.iconWrapper}>
                    <Blurred3DBadge
                        src={item.icons}
                        symbol={item.symbol}
                        product={item.product}
                        containerSize={scaleUp(30)}
                        size={scaleUp(30)}
                        circular
                    />
                </View>

                <View style={styles.symbolContainer}>
                    {useStackedSymbolLayout ? (
                        <View
                            style={styles.symbolStack}
                            className="flex flex-col justify-start gap-1"
                        >
                            <View style={styles.symbolNameRow}>
                                <AppText
                                    style={[styles.symbolText, styles.symbolPrimaryText]}
                                    className="font-medium text-[--color-text]"
                                    fontFamily="medium"
                                    numberOfLines={1}
                                    ellipsizeMode="tail"
                                    useFontForAllLanguages
                                >
                                    {primarySymbol}
                                </AppText>
                                {showUsdtSuffix ? (
                                    <AppText
                                        style={styles.contractTagText}
                                        className="font-[500] ml-1 text-[--color-text-subtle]"
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        / USDT
                                    </AppText>
                                ) : null}
                                {showPerpetualTag ? (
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
                                ) : null}
                            </View>
                            {subtitleText ? (
                                <AppText
                                    style={[styles.symbolText12, styles.symbolPrimaryText]}
                                    className="font-medium text-[--color-text-subtle]"
                                    fontFamily="medium"
                                    numberOfLines={1}
                                    ellipsizeMode="tail"
                                    useFontForAllLanguages
                                >
                                    {subtitleText}
                                </AppText>
                            ) : null}
                        </View>
                    ) : (
                        <View style={styles.symbolRow}>
                            <AppText
                                style={styles.symbolText}
                                className="font-medium text-[--color-text]"
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {displaySymbol}
                            </AppText>
                        </View>
                    )}
                </View>

                {showOpeningCountdown ? (
                    <OpeningCountdown targetTimestamp={gateOpenTime} />
                ) : (
                    <>
                        <AppText
                            style={styles.priceText}
                            className="text-right font-medium text-[--color-text]"
                            fontFamily="medium"
                            useFontForAllLanguages
                        >
                            {priceText}
                        </AppText>

                        <View
                            className="items-center"
                            style={[styles.changeBadge, { backgroundColor: badgeColor }]}
                        >
                            <AppText
                                style={styles.changeText}
                                className="font-[500] text-[#FFF]"
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {changeText}
                            </AppText>
                        </View>
                    </>
                )}
            </Pressable>
        </View>
    )
})

const SortableMarketRow = memo(function SortableMarketRow({
    item,
    itemKey,
    quote,
    index,
    itemCount,
    activeCategoryKey,
    language,
    shouldDisableItemPress,
    shouldSuppressItemPress,
    onOpenPopover,
    onDragStart,
    onDragMove,
    onDragAutoScroll,
    onDragEnd,
    onDragCancel,
    positions,
    activeKey,
    isDropCommitting,
    activeIndex,
    targetIndex,
    dragStartPosition,
    dragStartScrollY,
    dragGestureTranslateY,
    dragTranslateY,
    listViewportHeight,
    listContentHeight,
    listScrollY,
    cancelDragForFavoritePopover,
    activeBackgroundColor,
}: {
    item: MarketRowItem
    itemKey: string
    quote?: Partial<MarketRowItem>
    index: number
    itemCount: number
    activeCategoryKey?: string
    language: string
    shouldDisableItemPress?: () => boolean
    shouldSuppressItemPress?: () => boolean
    onOpenPopover: (item: MarketRowItem, isFavorite: boolean, index: number) => void
    onDragStart: (item: MarketRowItem, index: number) => void
    onDragMove: () => void
    onDragAutoScroll: (direction: -1 | 0 | 1, payload?: DragAutoScrollDebugPayload) => void
    onDragEnd: (fromIndex: number, toIndex: number) => void
    onDragCancel: () => void
    positions: SharedValue<PositionMap>
    activeKey: SharedValue<string>
    isDropCommitting: SharedValue<boolean>
    activeIndex: SharedValue<number>
    targetIndex: SharedValue<number>
    dragStartPosition: SharedValue<number>
    dragStartScrollY: SharedValue<number>
    dragGestureTranslateY: SharedValue<number>
    dragTranslateY: SharedValue<number>
    listViewportHeight: SharedValue<number>
    listContentHeight: SharedValue<number>
    listScrollY: SharedValue<number>
    cancelDragForFavoritePopover: SharedValue<boolean>
    activeBackgroundColor: string
}) {
    const hasMoved = useSharedValue(false)
    const hasEnded = useSharedValue(false)
    const lastHapticTargetIndex = useSharedValue(-1)
    const panGesture = useMemo(
        () =>
            Gesture.Pan()
                .activateAfterLongPress(DRAG_SORT_LONG_PRESS_DELAY_MS)
                .onStart(() => {
                    const currentPosition = positions.value[itemKey] ?? index
                    cancelDragForFavoritePopover.value = false
                    hasMoved.value = false
                    hasEnded.value = false
                    dragStartPosition.value = currentPosition
                    dragStartScrollY.value = listScrollY.value
                    dragGestureTranslateY.value = 0
                    lastHapticTargetIndex.value = currentPosition
                    activeKey.value = itemKey
                    isDropCommitting.value = false
                    activeIndex.value = currentPosition
                    targetIndex.value = currentPosition
                    dragTranslateY.value = 0
                    runOnJS(triggerDragReadyHaptic)()
                    runOnJS(onDragStart)(item, index)
                })
                .onUpdate((event) => {
                    if (cancelDragForFavoritePopover.value) {
                        return
                    }

                    const startTop = dragStartPosition.value * MARKET_ROW_HEIGHT
                    dragGestureTranslateY.value = event.translationY
                    const nextTranslateY = getClampedDragTranslateY(
                        dragGestureTranslateY.value,
                        listScrollY.value,
                        dragStartScrollY.value,
                        dragStartPosition.value,
                        itemCount,
                    )

                    dragTranslateY.value = nextTranslateY

                    if (!hasMoved.value && Math.abs(nextTranslateY) > DRAG_MOVE_THRESHOLD) {
                        hasMoved.value = true
                        runOnJS(onDragMove)()
                    }

                    const nextIndex = getDragTargetIndex(
                        nextTranslateY,
                        dragStartPosition.value,
                        itemCount,
                    )

                    if (nextIndex !== targetIndex.value) {
                        const nextPositions = { ...positions.value }
                        const previousTargetIndex = targetIndex.value

                        Object.keys(nextPositions).forEach((key) => {
                            if (key === itemKey) return

                            const position = positions.value[key]

                            if (nextIndex > previousTargetIndex) {
                                if (position > previousTargetIndex && position <= nextIndex) {
                                    nextPositions[key] = position - 1
                                }
                            } else if (nextIndex < previousTargetIndex) {
                                if (position < previousTargetIndex && position >= nextIndex) {
                                    nextPositions[key] = position + 1
                                }
                            }
                        })

                        nextPositions[itemKey] = nextIndex
                        positions.value = nextPositions

                        if (nextIndex !== lastHapticTargetIndex.value) {
                            lastHapticTargetIndex.value = nextIndex
                            runOnJS(triggerDragMoveHaptic)()
                        }

                        targetIndex.value = nextIndex
                    }

                    const maxScrollY = Math.max(
                        0,
                        listContentHeight.value - listViewportHeight.value,
                    )
                    if (maxScrollY > 0) {
                        const rowCenterY =
                            startTop + nextTranslateY - listScrollY.value + MARKET_ROW_HEIGHT / 2
                        const autoScrollPayload = {
                            rowCenterY,
                            viewportHeight: listViewportHeight.value,
                            contentHeight: listContentHeight.value,
                            scrollY: listScrollY.value,
                            maxScrollY,
                            targetIndex: nextIndex,
                            itemCount,
                        }

                        if (
                            rowCenterY >
                                listViewportHeight.value - DRAG_AUTO_SCROLL_EDGE_DISTANCE &&
                            listScrollY.value < maxScrollY
                        ) {
                            runOnJS(onDragAutoScroll)(1, autoScrollPayload)
                        } else if (
                            rowCenterY < DRAG_AUTO_SCROLL_EDGE_DISTANCE &&
                            listScrollY.value > 0
                        ) {
                            runOnJS(onDragAutoScroll)(-1, autoScrollPayload)
                        } else {
                            runOnJS(onDragAutoScroll)(0, autoScrollPayload)
                        }
                    } else {
                        runOnJS(onDragAutoScroll)(0, {
                            rowCenterY: 0,
                            viewportHeight: listViewportHeight.value,
                            contentHeight: listContentHeight.value,
                            scrollY: listScrollY.value,
                            maxScrollY,
                            targetIndex: nextIndex,
                            itemCount,
                        })
                    }
                })
                .onEnd(() => {
                    if (cancelDragForFavoritePopover.value) {
                        runOnJS(onDragCancel)()
                        activeKey.value = ''
                        isDropCommitting.value = false
                        activeIndex.value = -1
                        targetIndex.value = -1
                        dragStartPosition.value = -1
                        dragStartScrollY.value = 0
                        dragGestureTranslateY.value = 0
                        dragTranslateY.value = 0
                        hasMoved.value = false
                        hasEnded.value = false
                        lastHapticTargetIndex.value = -1
                        return
                    }

                    const fromIndex = dragStartPosition.value
                    const toIndex = targetIndex.value
                    hasEnded.value = true

                    if (hasMoved.value) {
                        dragTranslateY.value = withTiming(
                            (toIndex - dragStartPosition.value) * MARKET_ROW_HEIGHT,
                            { duration: 90 },
                            (finished) => {
                                isDropCommitting.value = true
                                dragGestureTranslateY.value = 0
                                dragTranslateY.value = 0
                                hasEnded.value = false

                                if (finished) {
                                    runOnJS(onDragEnd)(fromIndex, toIndex)
                                } else {
                                    runOnJS(onDragCancel)()
                                }
                            },
                        )
                    } else {
                        runOnJS(onDragCancel)()
                        activeKey.value = ''
                        isDropCommitting.value = false
                        activeIndex.value = -1
                        targetIndex.value = -1
                        dragGestureTranslateY.value = 0
                        dragTranslateY.value = 0
                        hasEnded.value = false
                    }

                    hasMoved.value = false
                    lastHapticTargetIndex.value = -1
                })
                .onFinalize(() => {
                    if (
                        !hasEnded.value &&
                        !isDropCommitting.value &&
                        activeKey.value === itemKey &&
                        !hasMoved.value
                    ) {
                        runOnJS(onDragCancel)()
                        activeKey.value = ''
                        isDropCommitting.value = false
                        activeIndex.value = -1
                        targetIndex.value = -1
                        dragGestureTranslateY.value = 0
                        dragTranslateY.value = 0
                        hasMoved.value = false
                        lastHapticTargetIndex.value = -1
                    }
                }),
        [
            activeIndex,
            activeKey,
            cancelDragForFavoritePopover,
            dragGestureTranslateY,
            dragStartPosition,
            dragStartScrollY,
            dragTranslateY,
            hasEnded,
            hasMoved,
            index,
            isDropCommitting,
            item,
            itemKey,
            itemCount,
            lastHapticTargetIndex,
            listContentHeight,
            listScrollY,
            listViewportHeight,
            onDragAutoScroll,
            onDragCancel,
            onDragEnd,
            onDragMove,
            onDragStart,
            positions,
            targetIndex,
        ],
    )

    const animatedStyle = useAnimatedStyle(() => {
        const currentPosition = positions.value[itemKey] ?? index
        const isActive = activeKey.value === itemKey
        const offset = (currentPosition - index) * MARKET_ROW_HEIGHT
        const activeStartOffset = (dragStartPosition.value - index) * MARKET_ROW_HEIGHT

        if (isActive) {
            return {
                zIndex: 20,
                // elevation: 10,
                backgroundColor: activeBackgroundColor,
                // shadowColor: 'rgba(255, 255, 255, 0.1)',
                // shadowOffset: { width: 0, height: DRAG_ACTIVE_SHADOW_OFFSET_Y },
                // shadowOpacity: 0.2,
                // shadowRadius: DRAG_ACTIVE_SHADOW_RADIUS,
                transform: [
                    {
                        translateY: isDropCommitting.value
                            ? offset
                            : activeStartOffset + dragTranslateY.value,
                    },
                ],
            }
        }

        if (activeKey.value) {
            return {
                zIndex: 0,
                elevation: 0,
                backgroundColor: 'transparent',
                borderWidth: 0,
                shadowOpacity: 0,
                transform: [{ translateY: withTiming(offset, { duration: 90 }) }],
            }
        }

        return {
            zIndex: 0,
            elevation: 0,
            backgroundColor: 'transparent',
            borderWidth: 0,
            shadowOpacity: 0,
            transform: [{ translateY: offset }],
        }
    }, [activeBackgroundColor, index, itemKey])

    return (
        <GestureDetector gesture={panGesture}>
            <Animated.View style={[animatedStyle]}>
                <MarketRow
                    item={item}
                    quote={quote}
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
    quoteMap,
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
    mainTabKey,
    activeCategoryKey,
    sortUnlockKey,
    onPressMore,
    onRetry,
    showEmptyActionButton = false,
    shouldDisableItemPress,
    isFavoritesList = false,
    dragSortEnabled = false,
    useNativeFavoriteDragSort = false,
    preserveVisualOrderOnDragEnd = false,
    onDragSortingChange,
    onDragSortEnd,
    openingCountdownEnabled = true,
}: Props) {
    const listGetItemKey = useCallback((item: MarketRowItem, _index?: number) => {
        return getMarketListItemKey(item, 0)
    }, [])

    return (
        <ListOpeningCountdownProvider
            mainTabKey={mainTabKey ?? (isFavoritesList ? 'favorites' : undefined)}
            categoryKey={activeCategoryKey}
            quoteMap={quoteMap}
            getItemKey={listGetItemKey as (item: object, index?: number) => string}
            items={items}
            enabled={openingCountdownEnabled}
        >
            <MarketListInner
                scrollEnabled={scrollEnabled}
                items={items}
                quoteMap={quoteMap}
                loading={loading}
                error={error}
                hasRequested={hasRequested}
                limit={limit}
                showHeader={showHeader}
                sortState={sortState}
                onPressSortPrice={onPressSortPrice}
                onPressSortChange={onPressSortChange}
                emptyText={emptyText}
                contentContainerStyle={contentContainerStyle}
                mainTabKey={mainTabKey}
                activeCategoryKey={activeCategoryKey}
                sortUnlockKey={sortUnlockKey}
                onPressMore={onPressMore}
                onRetry={onRetry}
                showEmptyActionButton={showEmptyActionButton}
                shouldDisableItemPress={shouldDisableItemPress}
                isFavoritesList={isFavoritesList}
                dragSortEnabled={dragSortEnabled}
                useNativeFavoriteDragSort={useNativeFavoriteDragSort}
                preserveVisualOrderOnDragEnd={preserveVisualOrderOnDragEnd}
                onDragSortingChange={onDragSortingChange}
                onDragSortEnd={onDragSortEnd}
            />
        </ListOpeningCountdownProvider>
    )
}

function MarketListInner({
    scrollEnabled = true,
    items,
    quoteMap,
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
    mainTabKey: _mainTabKey,
    activeCategoryKey,
    sortUnlockKey,
    onPressMore,
    onRetry,
    showEmptyActionButton = false,
    shouldDisableItemPress,
    isFavoritesList = false,
    dragSortEnabled = false,
    useNativeFavoriteDragSort = false,
    preserveVisualOrderOnDragEnd = false,
    onDragSortingChange,
    onDragSortEnd,
}: Props) {
    const { i18n } = useTranslation()
    const dispatch = useDispatch<AppDispatch>()
    const { theme } = useSelector((state: any) => state.user)
    const { requireLogin } = useRequireLogin()
    const toast = useToast() as ToastInstance | null
    const countdownCtx = useListOpeningCountdownContext()
    const rootRef = useRef<View>(null)
    const listLayerRef = useRef<View>(null)
    const listLayerHandleRef = useRef<number | null>(null)
    const flatListRef = useRef<FlatList<MarketRowItem>>(null)
    const scrollViewRef = useRef<ScrollView>(null)
    const listTopRef = useRef(0)
    const scrollYRef = useRef(0)
    const headerHeightRef = useRef(0)
    const dragStartOrderKeyRef = useRef('')
    const dragStartPositionsRef = useRef<PositionMap | null>(null)
    const visualOrderLockedRef = useRef(false)
    const lastMembershipKeyRef = useRef(getMarketListMembershipKey(items))
    const lastCategoryKeyRef = useRef<string | undefined>(activeCategoryKey)
    const lastSortUnlockKeyRef = useRef<string | undefined>(sortUnlockKey)
    const shouldPreserveVisualOrderRef = useRef(false)
    const suppressNextPressRef = useRef(false)
    const favoritePopoverFromDragRef = useRef(false)
    const favoriteLongPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const dragAutoScrollDirectionRef = useRef<-1 | 0 | 1>(0)
    const dragAutoScrollFrameRef = useRef<number | null>(null)
    const requestedAutoScrollYRef = useRef(0)
    const visualScrollYRef = useRef(0)
    const isCommittingVisualScrollRef = useRef(false)
    const lastDragAutoScrollFrameAtRef = useRef(0)
    const dragPositions = useSharedValue<PositionMap>({})
    const activeDragKey = useSharedValue('')
    const isDropCommitting = useSharedValue(false)
    const activeDragIndex = useSharedValue(-1)
    const targetDragIndex = useSharedValue(-1)
    const dragStartPosition = useSharedValue(-1)
    const dragStartScrollY = useSharedValue(0)
    const dragGestureTranslateY = useSharedValue(0)
    const dragTranslateY = useSharedValue(0)
    const listViewportHeight = useSharedValue(0)
    const listContentHeight = useSharedValue(0)
    const listScrollY = useSharedValue(0)
    const listVisualTranslateY = useSharedValue(0)
    const cancelDragForFavoritePopover = useSharedValue(false)
    const [openFavoritePopover, setOpenFavoritePopover] = useState<OpenFavoritePopover>(null)
    const [hiddenFavoriteKeys, setHiddenFavoriteKeys] = useState<Record<string, boolean>>({})
    const [isDragSorting, setIsDragSorting] = useState(false)
    const currentLanguage = i18n.resolvedLanguage ?? i18n.language
    const dragActiveBackgroundColor = theme === 'dark' ? '#141415' : '#F5F5F5'
    const shouldUseNativeFavoriteDragSort =
        isFavoritesList && dragSortEnabled && useNativeFavoriteDragSort
    const shouldUseNativeScrollContainer = scrollEnabled || shouldUseNativeFavoriteDragSort
    const shouldEnableNativeScroll = scrollEnabled || (isFavoritesList && !isDragSorting)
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

    const displayItems = useMemo(
        () =>
            isFavoritesList ? items.filter((item) => !hiddenFavoriteKeys[getItemKey(item)]) : items,
        [getItemKey, hiddenFavoriteKeys, isFavoritesList, items],
    )
    const renderedItems = displayItems

    const openFavoritePopoverAtItem = useCallback(
        (
            item: MarketRowItem,
            isFavorite: boolean,
            index: number,
            options?: { visualIndex?: number; scrollY?: number },
        ) => {
            const screenWidth = Dimensions.get('window').width
            const left = screenWidth / 2 - FAVORITE_POPOVER_WIDTH / 2
            const itemKey = getMarketListItemKey(item, index)
            const visualIndex =
                options?.visualIndex ??
                ((isDragSorting || visualOrderLockedRef.current) && !shouldUseNativeFavoriteDragSort
                    ? (dragPositions.value[itemKey] ?? index)
                    : index)
            const currentScrollY = options?.scrollY ?? scrollYRef.current

            const openWithListTop = (listTop: number) => {
                listTopRef.current = listTop
                const rowTop = listTop + visualIndex * MARKET_ROW_HEIGHT - currentScrollY
                const anchorTop =
                    rowTop +
                    (Platform.OS === 'android' ? FAVORITE_POPOVER_ANDROID_ANCHOR_OFFSET : 0)
                const top = Math.max(
                    scaleUpVertical(8),
                    anchorTop - FAVORITE_POPOVER_HEIGHT - FAVORITE_POPOVER_GAP,
                )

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
                openWithListTop(listTopRef.current)
            }
        },
        [dragPositions, getItemKey, isDragSorting, shouldUseNativeFavoriteDragSort],
    )

    const openFavoritePopoverFromDragIdle = useCallback(
        (item: MarketRowItem, index: number) => {
            clearFavoriteLongPressTimer()
            favoritePopoverFromDragRef.current = true
            suppressNextPressRef.current = true
            const stablePositions = {
                ...(dragStartPositionsRef.current ?? dragPositions.value),
            }
            const itemKey = getMarketListItemKey(item, index)
            const visualIndex = stablePositions[itemKey] ?? index
            runOnUI(
                (
                    positions: PositionMap,
                    dragPositionsValue: SharedValue<PositionMap>,
                    activeKeyValue: SharedValue<string>,
                    dropCommittingValue: SharedValue<boolean>,
                    activeIndexValue: SharedValue<number>,
                    targetIndexValue: SharedValue<number>,
                    startPositionValue: SharedValue<number>,
                    startScrollYValue: SharedValue<number>,
                    gestureTranslateYValue: SharedValue<number>,
                    translateYValue: SharedValue<number>,
                    cancelValue: SharedValue<boolean>,
                ) => {
                    'worklet'
                    cancelValue.value = true
                    dragPositionsValue.value = positions
                    activeKeyValue.value = ''
                    dropCommittingValue.value = false
                    activeIndexValue.value = -1
                    targetIndexValue.value = -1
                    startPositionValue.value = -1
                    startScrollYValue.value = 0
                    gestureTranslateYValue.value = 0
                    translateYValue.value = 0
                },
            )(
                stablePositions,
                dragPositions,
                activeDragKey,
                isDropCommitting,
                activeDragIndex,
                targetDragIndex,
                dragStartPosition,
                dragStartScrollY,
                dragGestureTranslateY,
                dragTranslateY,
                cancelDragForFavoritePopover,
            )
            setIsDragSorting(false)
            onDragSortingChange?.(false)

            requestAnimationFrame(() => {
                if (shouldDisableItemPress?.()) return
                openFavoritePopoverAtItem(item, getItemFavoriteValue(item), index, { visualIndex })
            })
        },
        [
            clearFavoriteLongPressTimer,
            activeDragIndex,
            activeDragKey,
            cancelDragForFavoritePopover,
            dragGestureTranslateY,
            dragPositions,
            dragStartPosition,
            dragStartScrollY,
            dragTranslateY,
            isDropCommitting,
            onDragSortingChange,
            openFavoritePopoverAtItem,
            shouldDisableItemPress,
            targetDragIndex,
        ],
    )

    const nativeSortableResetKey = useMemo(
        () =>
            Platform.OS === 'android'
                ? [
                      'native-favorites',
                      activeCategoryKey ?? '',
                      sortUnlockKey ?? '',
                      getMarketListOrderKey(renderedItems),
                  ].join(':')
                : 'native-favorites',
        [activeCategoryKey, renderedItems, sortUnlockKey],
    )
    const listExtraData = useMemo(
        () => ({ currentLanguage, dragSortEnabled, quoteMap }),
        [currentLanguage, dragSortEnabled, quoteMap],
    )

    useEffect(() => {
        if (isDragSorting) return

        const renderedOrderKey = getMarketListOrderKey(renderedItems)
        const membershipKey = getMarketListMembershipKey(renderedItems)
        const visualOrderKey = getMarketListVisualOrderKey(renderedItems, dragPositions.value)
        const categoryChanged = lastCategoryKeyRef.current !== activeCategoryKey
        const sortUnlockKeyChanged = lastSortUnlockKeyRef.current !== sortUnlockKey
        const membershipChanged = lastMembershipKeyRef.current !== membershipKey

        if (categoryChanged || sortUnlockKeyChanged || membershipChanged) {
            visualOrderLockedRef.current = false
            shouldPreserveVisualOrderRef.current = false
            lastCategoryKeyRef.current = activeCategoryKey
            lastSortUnlockKeyRef.current = sortUnlockKey
            lastMembershipKeyRef.current = membershipKey
        } else if (preserveVisualOrderOnDragEnd && visualOrderLockedRef.current) {
            activeDragKey.value = ''
            isDropCommitting.value = false
            activeDragIndex.value = -1
            targetDragIndex.value = -1
            dragStartPosition.value = -1
            dragStartScrollY.value = 0
            dragGestureTranslateY.value = 0
            dragTranslateY.value = 0
            return
        }

        if (
            preserveVisualOrderOnDragEnd &&
            shouldPreserveVisualOrderRef.current &&
            renderedOrderKey === visualOrderKey
        ) {
            shouldPreserveVisualOrderRef.current = false
            visualOrderLockedRef.current = true
            dragStartOrderKeyRef.current = renderedOrderKey
            activeDragKey.value = ''
            isDropCommitting.value = false
            activeDragIndex.value = -1
            targetDragIndex.value = -1
            dragStartPosition.value = -1
            dragStartScrollY.value = 0
            dragGestureTranslateY.value = 0
            dragTranslateY.value = 0
            return
        }

        if (
            preserveVisualOrderOnDragEnd &&
            shouldPreserveVisualOrderRef.current &&
            renderedOrderKey === dragStartOrderKeyRef.current
        ) {
            visualOrderLockedRef.current = true
            return
        }

        visualOrderLockedRef.current = false
        shouldPreserveVisualOrderRef.current = false
        dragStartOrderKeyRef.current = renderedOrderKey
        lastMembershipKeyRef.current = membershipKey
        lastCategoryKeyRef.current = activeCategoryKey
        lastSortUnlockKeyRef.current = sortUnlockKey
        dragPositions.value = getMarketListPositions(renderedItems)
        activeDragKey.value = ''
        isDropCommitting.value = false
        activeDragIndex.value = -1
        targetDragIndex.value = -1
        dragStartPosition.value = -1
        dragStartScrollY.value = 0
        dragGestureTranslateY.value = 0
        dragTranslateY.value = 0
        dragStartPositionsRef.current = null
    }, [
        activeDragIndex,
        activeDragKey,
        dragGestureTranslateY,
        dragStartPosition,
        dragStartScrollY,
        dragPositions,
        dragTranslateY,
        isDropCommitting,
        isDragSorting,
        activeCategoryKey,
        sortUnlockKey,
        preserveVisualOrderOnDragEnd,
        renderedItems,
        targetDragIndex,
    ])

    useEffect(() => {
        listContentHeight.value = Math.max(
            listContentHeight.value,
            renderedItems.length * MARKET_ROW_HEIGHT,
        )
    }, [listContentHeight, renderedItems.length])

    const attachScrollViewRef = useCallback((node: ScrollView | null) => {
        scrollViewRef.current = node
    }, [])

    const stopDragAutoScroll = useCallback(() => {
        dragAutoScrollDirectionRef.current = 0

        if (dragAutoScrollFrameRef.current !== null) {
            cancelAnimationFrame(dragAutoScrollFrameRef.current)
            dragAutoScrollFrameRef.current = null
        }
        lastDragAutoScrollFrameAtRef.current = 0
    }, [])

    const syncScrollStateToActual = useCallback(
        (actualScrollY: number) => {
            requestedAutoScrollYRef.current = actualScrollY
            visualScrollYRef.current = actualScrollY
            listScrollY.value = actualScrollY
            listVisualTranslateY.value = 0
            isCommittingVisualScrollRef.current = false
        },
        [listScrollY, listVisualTranslateY],
    )

    const syncDragTargetIndex = useCallback(
        (nextIndex: number) => {
            const itemKey = activeDragKey.value
            const previousTargetIndex = targetDragIndex.value

            if (!itemKey || nextIndex === previousTargetIndex) return

            const nextPositions = { ...dragPositions.value }

            Object.keys(nextPositions).forEach((key) => {
                if (key === itemKey) return

                const position = dragPositions.value[key]

                if (nextIndex > previousTargetIndex) {
                    if (position > previousTargetIndex && position <= nextIndex) {
                        nextPositions[key] = position - 1
                    }
                } else if (nextIndex < previousTargetIndex) {
                    if (position < previousTargetIndex && position >= nextIndex) {
                        nextPositions[key] = position + 1
                    }
                }
            })

            nextPositions[itemKey] = nextIndex
            dragPositions.value = nextPositions
            targetDragIndex.value = nextIndex
        },
        [activeDragKey, dragPositions, targetDragIndex],
    )

    const syncDragPositionForScroll = useCallback(
        (nextScrollY: number) => {
            const startPosition = dragStartPosition.value

            if (startPosition < 0) return

            const nextTranslateY = getClampedDragTranslateY(
                dragGestureTranslateY.value,
                nextScrollY,
                dragStartScrollY.value,
                startPosition,
                renderedItems.length,
            )
            const nextIndex = getDragTargetIndex(
                nextTranslateY,
                startPosition,
                renderedItems.length,
            )

            dragTranslateY.value = nextTranslateY
            syncDragTargetIndex(nextIndex)
        },
        [
            dragGestureTranslateY,
            dragStartPosition,
            dragStartScrollY,
            dragTranslateY,
            renderedItems.length,
            syncDragTargetIndex,
        ],
    )

    const scrollFavoritesTo = useCallback((nextScrollY: number) => {
        const scrollView = scrollViewRef.current as {
            scrollTo?: (options: { x?: number; y?: number; animated?: boolean }) => void
            getNativeScrollRef?: () => {
                scrollTo?: (options: { x?: number; y?: number; animated?: boolean }) => void
            } | null
            getScrollResponder?: () => {
                scrollResponderScrollTo?: (options: {
                    x?: number
                    y?: number
                    animated?: boolean
                }) => void
            } | null
        } | null

        const nativeScrollRef = scrollView?.getNativeScrollRef?.() ?? null
        const scrollResponder = scrollView?.getScrollResponder?.() ?? null

        if (typeof scrollView?.scrollTo === 'function') {
            scrollView.scrollTo({ y: nextScrollY, animated: false })
            return
        }

        if (typeof nativeScrollRef?.scrollTo === 'function') {
            nativeScrollRef.scrollTo({ y: nextScrollY, animated: false })
            return
        }

        if (typeof scrollResponder?.scrollResponderScrollTo === 'function') {
            scrollResponder.scrollResponderScrollTo({ y: nextScrollY, animated: false })
        }
    }, [])

    const commitFavoritesVisualScroll = useCallback(() => {
        if (!isFavoritesList) return

        const targetScrollY = visualScrollYRef.current
        requestedAutoScrollYRef.current = targetScrollY
        isCommittingVisualScrollRef.current = true
        scrollFavoritesTo(targetScrollY)
    }, [isFavoritesList, scrollFavoritesTo])

    const runDragAutoScrollFrame = useCallback(() => {
        dragAutoScrollFrameRef.current = null

        const direction = dragAutoScrollDirectionRef.current
        const maxScrollY = Math.max(0, listContentHeight.value - listViewportHeight.value)
        const startPosition = activeDragIndex.value
        const now = Date.now()

        if (!direction || maxScrollY <= 0 || startPosition < 0 || !activeDragKey.value) {
            stopDragAutoScroll()
            return
        }

        if (
            lastDragAutoScrollFrameAtRef.current > 0 &&
            now - lastDragAutoScrollFrameAtRef.current < DRAG_AUTO_SCROLL_FRAME_INTERVAL_MS
        ) {
            dragAutoScrollFrameRef.current = requestAnimationFrame(runDragAutoScrollFrame)
            return
        }

        lastDragAutoScrollFrameAtRef.current = now

        const previousScrollY = requestedAutoScrollYRef.current
        const nextScrollY = Math.min(
            Math.max(previousScrollY + direction * DRAG_AUTO_SCROLL_STEP, 0),
            maxScrollY,
        )

        if (nextScrollY === previousScrollY) {
            stopDragAutoScroll()
            return
        }

        if (isFavoritesList) {
            requestedAutoScrollYRef.current = nextScrollY
            visualScrollYRef.current = nextScrollY
            listScrollY.value = nextScrollY
            listVisualTranslateY.value = -(nextScrollY - scrollYRef.current)
            syncDragPositionForScroll(nextScrollY)
        } else {
            requestedAutoScrollYRef.current = nextScrollY
            visualScrollYRef.current = nextScrollY
            listScrollY.value = nextScrollY
            syncDragPositionForScroll(nextScrollY)
            flatListRef.current?.scrollToOffset({
                offset: nextScrollY,
                animated: false,
            })
        }

        dragAutoScrollFrameRef.current = requestAnimationFrame(runDragAutoScrollFrame)
    }, [
        activeDragIndex,
        activeDragKey,
        isFavoritesList,
        listContentHeight,
        listViewportHeight,
        listScrollY,
        listVisualTranslateY,
        stopDragAutoScroll,
        syncDragPositionForScroll,
    ])

    const handleDragAutoScroll = useCallback(
        (direction: -1 | 0 | 1, _payload?: DragAutoScrollDebugPayload) => {
            dragAutoScrollDirectionRef.current = direction

            if (!direction) {
                stopDragAutoScroll()
                return
            }

            if (dragAutoScrollFrameRef.current === null) {
                dragAutoScrollFrameRef.current = requestAnimationFrame(runDragAutoScrollFrame)
            }
        },
        [runDragAutoScrollFrame, stopDragAutoScroll],
    )

    const handleDragSortStart = useCallback(
        (item: MarketRowItem, index: number) => {
            closeFavoritePopover()
            clearFavoriteLongPressTimer()
            favoritePopoverFromDragRef.current = false
            cancelDragForFavoritePopover.value = false
            stopDragAutoScroll()
            syncScrollStateToActual(scrollYRef.current)
            suppressNextPressRef.current = true
            dragStartOrderKeyRef.current = getMarketListOrderKey(renderedItems)
            dragStartPositionsRef.current = { ...dragPositions.value }
            shouldPreserveVisualOrderRef.current = false
            setIsDragSorting(true)
            onDragSortingChange?.(true)

            favoriteLongPressTimerRef.current = setTimeout(() => {
                openFavoritePopoverFromDragIdle(item, index)
            }, FAVORITE_LONG_PRESS_DELAY_MS - DRAG_SORT_LONG_PRESS_DELAY_MS)
        },
        [
            cancelDragForFavoritePopover,
            clearFavoriteLongPressTimer,
            closeFavoritePopover,
            onDragSortingChange,
            openFavoritePopoverFromDragIdle,
            dragPositions,
            renderedItems,
            stopDragAutoScroll,
            syncScrollStateToActual,
        ],
    )

    const handleDragSortMove = useCallback(() => {
        clearFavoriteLongPressTimer()
    }, [clearFavoriteLongPressTimer])

    const handleDragSortCancel = useCallback(() => {
        clearFavoriteLongPressTimer()
        stopDragAutoScroll()
        commitFavoritesVisualScroll()
        favoritePopoverFromDragRef.current = false
        cancelDragForFavoritePopover.value = false
        setIsDragSorting(false)
        onDragSortingChange?.(false)
        shouldPreserveVisualOrderRef.current = false
        if (!(preserveVisualOrderOnDragEnd && visualOrderLockedRef.current)) {
            visualOrderLockedRef.current = false
            dragPositions.value = getMarketListPositions(renderedItems)
        }
        activeDragKey.value = ''
        isDropCommitting.value = false
        activeDragIndex.value = -1
        targetDragIndex.value = -1
        dragStartPosition.value = -1
        dragStartScrollY.value = 0
        dragGestureTranslateY.value = 0
        dragTranslateY.value = 0
        dragStartPositionsRef.current = null
    }, [
        activeDragIndex,
        activeDragKey,
        cancelDragForFavoritePopover,
        clearFavoriteLongPressTimer,
        dragGestureTranslateY,
        dragStartPosition,
        dragStartScrollY,
        dragPositions,
        dragTranslateY,
        isDropCommitting,
        onDragSortingChange,
        commitFavoritesVisualScroll,
        preserveVisualOrderOnDragEnd,
        renderedItems,
        stopDragAutoScroll,
        targetDragIndex,
    ])

    const handleDragSortEnd = useCallback(
        (fromIndex: number, toIndex: number) => {
            clearFavoriteLongPressTimer()
            stopDragAutoScroll()
            commitFavoritesVisualScroll()

            if (favoritePopoverFromDragRef.current) {
                favoritePopoverFromDragRef.current = false
                requestAnimationFrame(() => {
                    handleDragSortCancel()
                })
                return
            }

            if (fromIndex === toIndex) {
                requestAnimationFrame(() => {
                    handleDragSortCancel()
                })
                return
            }

            const nextItems = getItemsByPositionMap(renderedItems, dragPositions.value)
            shouldPreserveVisualOrderRef.current = preserveVisualOrderOnDragEnd
            visualOrderLockedRef.current = preserveVisualOrderOnDragEnd
            onDragSortEnd?.(nextItems)

            requestAnimationFrame(() => {
                dragPositions.value = getMarketListPositions(nextItems)
                lastMembershipKeyRef.current = getMarketListMembershipKey(renderedItems)
                lastCategoryKeyRef.current = activeCategoryKey
                activeDragKey.value = ''
                isDropCommitting.value = false
                activeDragIndex.value = -1
                targetDragIndex.value = -1
                dragStartPosition.value = -1
                dragStartScrollY.value = 0
                dragGestureTranslateY.value = 0
                dragTranslateY.value = 0
                dragStartPositionsRef.current = null
                setIsDragSorting(false)
                onDragSortingChange?.(false)
            })
        },
        [
            activeDragIndex,
            activeDragKey,
            clearFavoriteLongPressTimer,
            dragGestureTranslateY,
            dragStartPosition,
            dragStartScrollY,
            dragPositions,
            dragTranslateY,
            handleDragSortCancel,
            isDropCommitting,
            onDragSortingChange,
            onDragSortEnd,
            commitFavoritesVisualScroll,
            preserveVisualOrderOnDragEnd,
            activeCategoryKey,
            renderedItems,
            stopDragAutoScroll,
            targetDragIndex,
        ],
    )

    const handleNativeDragSortStart = useCallback(
        (event: NativeSortableScrollDragEvent) => {
            closeFavoritePopover()
            clearFavoriteLongPressTimer()
            suppressNextPressRef.current = true
            setIsDragSorting(true)
            onDragSortingChange?.(true)
        },
        [clearFavoriteLongPressTimer, closeFavoritePopover, onDragSortingChange],
    )

    const handleNativeDragSortEnd = useCallback(
        (event: NativeSortableScrollDragEvent) => {
            const nativeEvent = event.nativeEvent
            const { fromIndex, toIndex, order } = nativeEvent

            clearFavoriteLongPressTimer()
            setIsDragSorting(false)
            onDragSortingChange?.(false)

            if (fromIndex === toIndex) {
                return
            }

            const nextItems = getItemsByOrderedKeys(renderedItems, order)
            onDragSortEnd?.(nextItems)
        },
        [clearFavoriteLongPressTimer, onDragSortEnd, onDragSortingChange, renderedItems],
    )

    const handleNativeFavoriteLongPress = useCallback(
        (event: NativeSortableScrollDragEvent) => {
            const nativeEvent = event.nativeEvent
            const targetKey = nativeEvent.order[nativeEvent.fromIndex]
            const item =
                renderedItems.find(
                    (candidate, index) => getMarketListItemKey(candidate, index) === targetKey,
                ) ?? renderedItems[nativeEvent.fromIndex]

            clearFavoriteLongPressTimer()
            setIsDragSorting(false)
            onDragSortingChange?.(false)
            suppressNextPressRef.current = true

            if (!item || shouldDisableItemPress?.()) {
                return
            }

            scrollYRef.current = nativeEvent.scrollY
            openFavoritePopoverAtItem(item, getItemFavoriteValue(item), nativeEvent.fromIndex, {
                visualIndex: nativeEvent.fromIndex,
                scrollY: nativeEvent.scrollY,
            })
        },
        [
            clearFavoriteLongPressTimer,
            getItemKey,
            onDragSortingChange,
            openFavoritePopoverAtItem,
            renderedItems,
            shouldDisableItemPress,
        ],
    )

    const handleNativeItemPress = useCallback(
        (event: NativeSortableScrollDragEvent) => {
            if (shouldDisableItemPress?.()) return

            const nativeEvent = event.nativeEvent
            const targetKey = nativeEvent.order[nativeEvent.fromIndex]
            const item =
                renderedItems.find(
                    (candidate, index) => getMarketListItemKey(candidate, index) === targetKey,
                ) ?? renderedItems[nativeEvent.fromIndex]

            if (!item) return

            const navItem = countdownCtx?.enrichItemForNavigation?.(item) ?? item

            if (
                activeCategoryKey === 'crypto' ||
                (activeCategoryKey !== 'crypto_futures' &&
                    (isItemCryptoContractCategory(navItem) || isItemCryptoSpotCategory(navItem)))
            ) {
                navigateCryptoDigitalItem(navigation, navItem)
                return
            }

            if (navItem.product === 1) {
                navigation.navigate('Stonks100ChartDetailsV2', navItem)
                return
            }

            navigation.navigate(
                'ContractDetails',
                buildContractDetailsRouteParams({
                    ...navItem,
                    marketCategoryKey: activeCategoryKey,
                }),
            )
        },
        [activeCategoryKey, countdownCtx, renderedItems, shouldDisableItemPress],
    )

    const shouldSuppressRowPress = useCallback(() => {
        if (!suppressNextPressRef.current) return false

        suppressNextPressRef.current = false
        return true
    }, [])

    useEffect(
        () => () => {
            clearFavoriteLongPressTimer()
            stopDragAutoScroll()
        },
        [clearFavoriteLongPressTimer, stopDragAutoScroll],
    )

    const handleListScroll = useCallback(
        (event: NativeSyntheticEvent<NativeScrollEvent>) => {
            const actualScrollY = event.nativeEvent.contentOffset.y

            scrollYRef.current = actualScrollY

            if (isCommittingVisualScrollRef.current) {
                const requestedScrollY = requestedAutoScrollYRef.current
                const remainingOffset = requestedScrollY - actualScrollY

                if (Math.abs(remainingOffset) <= DRAG_AUTO_SCROLL_STEP) {
                    syncScrollStateToActual(actualScrollY)
                    return
                }

                listScrollY.value = requestedScrollY
                listVisualTranslateY.value = -remainingOffset
                return
            }

            if (!isDragSorting) {
                syncScrollStateToActual(actualScrollY)
                return
            }

            listScrollY.value = visualScrollYRef.current
            listVisualTranslateY.value = -(visualScrollYRef.current - actualScrollY)
            syncDragPositionForScroll(visualScrollYRef.current)
        },
        [
            isDragSorting,
            listScrollY,
            listVisualTranslateY,
            syncDragPositionForScroll,
            syncScrollStateToActual,
        ],
    )

    const favoritesContentAnimatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: listVisualTranslateY.value }],
    }))

    const setListLayerRef = useCallback((node: View | null) => {
        listLayerRef.current = node
        listLayerHandleRef.current = node ? findNodeHandle(node) : null
    }, [])

    const updateListTop = useCallback(
        (event: LayoutChangeEvent) => {
            const target = (event.nativeEvent as { target?: number }).target ?? null
            listViewportHeight.value = event.nativeEvent.layout.height
            listLayerHandleRef.current = target

            requestAnimationFrame(() => {
                const node = listLayerRef.current ?? listLayerHandleRef.current
                measureInWindow(node, (_x, y) => {
                    listTopRef.current = y
                })
            })
        },
        [listViewportHeight],
    )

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

                    try {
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
                    } catch (error) {
                        dispatch(
                            updateMarketFavoriteStatus({
                                symbol: popover.item.symbol,
                                product: getFavoriteProduct(popover.item),
                                isFavorite: popover.isFavorite,
                            }),
                        )
                        if (popover.isFavorite) {
                            dispatch(addFavoriteSymbols([popover.item.symbol]))
                        } else {
                            dispatch(removeFavoriteSymbol(popover.item.symbol))
                        }
                        if (popover.isFavorite && isFavoritesList) {
                            setHiddenFavoriteKeys((prev) => {
                                const next = { ...prev }
                                delete next[popover.key]
                                return next
                            })
                        }
                        toast?.show?.({
                            message: error?.message || t('commonall_error_toast'),
                            duration: 2000,
                            position: 'center',
                            offset: -20,
                            type: 'error',
                        })
                    }
                },
                { stack: 'Market' },
            )
        },
        [closeFavoritePopover, dispatch, isFavoritesList, openFavoritePopover, requireLogin, toast],
    )
    const renderItem: ListRenderItem<MarketRowItem> = ({ item, index }) => {
        const itemKey = getMarketListItemKey(item, index)
        const quote = quoteMap?.[itemKey]

        if (dragSortEnabled) {
            return (
                <SortableMarketRow
                    item={item}
                    itemKey={itemKey}
                    quote={quote}
                    index={index}
                    itemCount={renderedItems.length}
                    activeCategoryKey={activeCategoryKey}
                    language={currentLanguage}
                    shouldDisableItemPress={shouldDisableItemPress}
                    shouldSuppressItemPress={shouldSuppressRowPress}
                    onOpenPopover={openFavoritePopoverAtItem}
                    onDragStart={handleDragSortStart}
                    onDragMove={handleDragSortMove}
                    onDragAutoScroll={handleDragAutoScroll}
                    onDragEnd={handleDragSortEnd}
                    onDragCancel={handleDragSortCancel}
                    positions={dragPositions}
                    activeKey={activeDragKey}
                    isDropCommitting={isDropCommitting}
                    activeIndex={activeDragIndex}
                    targetIndex={targetDragIndex}
                    dragStartPosition={dragStartPosition}
                    dragStartScrollY={dragStartScrollY}
                    dragGestureTranslateY={dragGestureTranslateY}
                    dragTranslateY={dragTranslateY}
                    listViewportHeight={listViewportHeight}
                    listContentHeight={listContentHeight}
                    listScrollY={listScrollY}
                    cancelDragForFavoritePopover={cancelDragForFavoritePopover}
                    activeBackgroundColor={dragActiveBackgroundColor}
                />
            )
        }

        return (
            <MarketRow
                item={item}
                quote={quote}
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
            style={[
                styles.headerLayer,
                { backgroundColor: jsTheme[theme === 'dark' ? 'dark' : 'light'].colorBackground },
            ]}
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
                    <AppButton
                        className="rounded-full"
                        style={styles.moreButton}
                        textStyle={styles.moreButtonText}
                        onPress={onRetry}
                        type="gray"
                    >
                        {t('commonall_btn_reload')}
                    </AppButton>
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
            {shouldUseNativeScrollContainer ? (
                <View
                    ref={setListLayerRef}
                    cssInterop={false}
                    collapsable={false}
                    style={[styles.listLayer, { flex: 1 }]}
                    onLayout={updateListTop}
                >
                    {isFavoritesList ? (
                        shouldUseNativeFavoriteDragSort ? (
                            <NativeSortableScrollView
                                key={nativeSortableResetKey}
                                style={{ flex: 1 }}
                                containerStyle={contentContainerStyle}
                                itemKeys={renderedItems.map((item, index) =>
                                    getMarketListItemKey(item, index),
                                )}
                                rowHeight={MARKET_ROW_HEIGHT}
                                longPressDelayMs={DRAG_SORT_LONG_PRESS_DELAY_MS}
                                favoriteLongPressDelayMs={FAVORITE_LONG_PRESS_DELAY_MS}
                                autoScrollEdgeDistance={DRAG_AUTO_SCROLL_EDGE_DISTANCE}
                                autoScrollStep={DRAG_AUTO_SCROLL_STEP}
                                dragActiveBackgroundColor={dragActiveBackgroundColor}
                                onItemPress={
                                    Platform.OS === 'android' ? handleNativeItemPress : undefined
                                }
                                onDragStart={handleNativeDragSortStart}
                                onDragEnd={handleNativeDragSortEnd}
                                onFavoriteLongPress={handleNativeFavoriteLongPress}
                            >
                                {renderedItems.map((item, index) => (
                                    <MarketRow
                                        key={getMarketListItemKey(item, index)}
                                        item={item}
                                        quote={quoteMap?.[getMarketListItemKey(item, index)]}
                                        index={index}
                                        activeCategoryKey={activeCategoryKey}
                                        language={currentLanguage}
                                        shouldDisableItemPress={shouldDisableItemPress}
                                        shouldSuppressItemPress={
                                            Platform.OS === 'android'
                                                ? () => true
                                                : shouldSuppressRowPress
                                        }
                                        onOpenPopover={openFavoritePopoverAtItem}
                                        disableFavoriteLongPress
                                        favoriteLongPressDelay={FAVORITE_LONG_PRESS_DELAY_MS}
                                    />
                                ))}
                            </NativeSortableScrollView>
                        ) : (
                            <ScrollView
                                ref={attachScrollViewRef}
                                cssInterop={false}
                                collapsable={false}
                                onScrollBeginDrag={closeFavoritePopover}
                                onScroll={handleListScroll}
                                onContentSizeChange={(_width, height) => {
                                    listContentHeight.value = height
                                }}
                                scrollEnabled={shouldEnableNativeScroll}
                                scrollEventThrottle={16}
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={contentContainerStyle}
                            >
                                <Animated.View style={favoritesContentAnimatedStyle}>
                                    {renderedItems.map((item, index) =>
                                        dragSortEnabled ? (
                                            <SortableMarketRow
                                                key={getMarketListItemKey(item, index)}
                                                item={item}
                                                itemKey={getMarketListItemKey(item, index)}
                                                quote={
                                                    quoteMap?.[getMarketListItemKey(item, index)]
                                                }
                                                index={index}
                                                itemCount={renderedItems.length}
                                                activeCategoryKey={activeCategoryKey}
                                                language={currentLanguage}
                                                shouldDisableItemPress={shouldDisableItemPress}
                                                shouldSuppressItemPress={shouldSuppressRowPress}
                                                onOpenPopover={openFavoritePopoverAtItem}
                                                onDragStart={handleDragSortStart}
                                                onDragMove={handleDragSortMove}
                                                onDragAutoScroll={handleDragAutoScroll}
                                                onDragEnd={handleDragSortEnd}
                                                onDragCancel={handleDragSortCancel}
                                                positions={dragPositions}
                                                activeKey={activeDragKey}
                                                isDropCommitting={isDropCommitting}
                                                activeIndex={activeDragIndex}
                                                targetIndex={targetDragIndex}
                                                dragStartPosition={dragStartPosition}
                                                dragStartScrollY={dragStartScrollY}
                                                dragGestureTranslateY={dragGestureTranslateY}
                                                dragTranslateY={dragTranslateY}
                                                listViewportHeight={listViewportHeight}
                                                listContentHeight={listContentHeight}
                                                listScrollY={listScrollY}
                                                cancelDragForFavoritePopover={
                                                    cancelDragForFavoritePopover
                                                }
                                                activeBackgroundColor={dragActiveBackgroundColor}
                                            />
                                        ) : (
                                            <MarketRow
                                                key={getMarketListItemKey(item, index)}
                                                item={item}
                                                quote={
                                                    quoteMap?.[getMarketListItemKey(item, index)]
                                                }
                                                index={index}
                                                activeCategoryKey={activeCategoryKey}
                                                language={currentLanguage}
                                                shouldDisableItemPress={shouldDisableItemPress}
                                                shouldSuppressItemPress={shouldSuppressRowPress}
                                                onOpenPopover={openFavoritePopoverAtItem}
                                            />
                                        ),
                                    )}
                                </Animated.View>
                            </ScrollView>
                        )
                    ) : (
                        <FlatList
                            ref={flatListRef}
                            data={renderedItems}
                            keyExtractor={getMarketListItemKey}
                            renderItem={renderItem}
                            extraData={listExtraData}
                            onScrollBeginDrag={closeFavoritePopover}
                            onScroll={handleListScroll}
                            onContentSizeChange={(_width, height) => {
                                listContentHeight.value = height
                            }}
                            scrollEnabled={shouldEnableNativeScroll}
                            scrollEventThrottle={16}
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={contentContainerStyle}
                            removeClippedSubviews={false}
                            initialNumToRender={12}
                            maxToRenderPerBatch={10}
                            windowSize={10}
                            updateCellsBatchingPeriod={50}
                        />
                    )}
                </View>
            ) : (
                <View
                    ref={setListLayerRef}
                    cssInterop={false}
                    collapsable={false}
                    onLayout={updateListTop}
                    style={contentContainerStyle}
                >
                    {renderedItems.map((item, index) =>
                        dragSortEnabled ? (
                            <SortableMarketRow
                                key={getMarketListItemKey(item, index)}
                                item={item}
                                itemKey={getMarketListItemKey(item, index)}
                                quote={quoteMap?.[getMarketListItemKey(item, index)]}
                                index={index}
                                itemCount={renderedItems.length}
                                activeCategoryKey={activeCategoryKey}
                                language={currentLanguage}
                                shouldDisableItemPress={shouldDisableItemPress}
                                shouldSuppressItemPress={shouldSuppressRowPress}
                                onOpenPopover={openFavoritePopoverAtItem}
                                onDragStart={handleDragSortStart}
                                onDragMove={handleDragSortMove}
                                onDragAutoScroll={handleDragAutoScroll}
                                onDragEnd={handleDragSortEnd}
                                onDragCancel={handleDragSortCancel}
                                positions={dragPositions}
                                activeKey={activeDragKey}
                                isDropCommitting={isDropCommitting}
                                activeIndex={activeDragIndex}
                                targetIndex={targetDragIndex}
                                dragStartPosition={dragStartPosition}
                                dragStartScrollY={dragStartScrollY}
                                dragGestureTranslateY={dragGestureTranslateY}
                                dragTranslateY={dragTranslateY}
                                listViewportHeight={listViewportHeight}
                                listContentHeight={listContentHeight}
                                listScrollY={listScrollY}
                                cancelDragForFavoritePopover={cancelDragForFavoritePopover}
                                activeBackgroundColor={dragActiveBackgroundColor}
                            />
                        ) : (
                            <MarketRow
                                key={getMarketListItemKey(item, index)}
                                item={item}
                                quote={quoteMap?.[getMarketListItemKey(item, index)]}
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
