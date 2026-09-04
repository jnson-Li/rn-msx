import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from '@/store'
import { dragSortFavorites, getFavoriteRecommendList } from '@/api/favorite'
import {
    bumpFavoriteSilentRefreshVersion,
    emitFavoriteOrderSync,
    setRecommendList,
} from '@/store/slices/favorite-slice'
import type { FavoriteBatchItem } from '@/types/favorite'
import type { LocalizedMarketCategoryItem, SortState } from '@/types/market'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import FavoriteRecommendGrid from './FavoriteRecommendGrid'
import MarketCategoryTabs from './MarketCategoryTabs'
import MarketList from './MarketList'
import { useMiniTickerQuoteMap } from '@/features/market/realtime/useMiniTickerQuoteMap'
import { useMarketWsQuoteEnabled } from '@/features/market/realtime/useMarketWsQuoteEnabled'
import { getMarketFavoriteQuoteKey } from '@/utils/marketListItemKey'
import { t } from 'i18next'
import { proportionalVerticalScale } from '@/utils/size-matters'

interface Props {
    scrollEnabled?: boolean
    isActive?: boolean
    scene: 'home' | 'market'
    list: any[]
    loading: boolean
    error: string | null
    hasRequested?: boolean
    limit?: number
    activeCategory: string
    activeCategoryConfig: LocalizedMarketCategoryItem[]
    sortState: SortState
    onChangeCategory: (category: string) => void
    onPressSortPrice: () => void
    onPressSortChange: () => void
    contentContainerStyle?: any
    onPressMore?: () => void
    onRetry?: () => void
    onCategoryTabsInteractionChange?: (interacting: boolean) => void
    onDragSortingChange?: (sorting: boolean) => void
    showCategoryTabs?: boolean
    shouldDisableItemPress?: () => boolean
}

const styles = StyleSheet.create({
    fullHeight: {
        height: '100%',
    },
    marketContent: {
        flex: 1,
    },
    homeRecommendContainer: {
        height: proportionalVerticalScale(440),
        marginTop: proportionalVerticalScale(20),
    },
    recommendLoadingContainer: {
        alignItems: 'center',
        justifyContent: 'center',
    },
})

const ENABLE_FAVORITE_DRAG_SORT = true

const mapFavoriteRecommendItems = (list: any[] = []) =>
    list.map((item, index) => ({
        icon: item.icon ?? '',
        symbol: item.symbol,
        name: item.name ?? item.symbol,
        quoteSymbol: '/USDT',
        product: item.product,
        type: Number(item.product ?? item.favoriteType ?? 1),
        selected: index < 8,
    }))

const getFavoriteItemId = (item: any) => item?.fav_id

const getFavoriteItemKey = (item: any) =>
    getFavoriteItemId(item) ?? `${item?.symbol ?? ''}:${item?.product ?? ''}`

const getFavoriteProduct = (item: any) => {
    const product = Number(item?.product ?? item?.favoriteType ?? item?.type)
    return Number.isFinite(product) ? product : ''
}

const getMarketQuoteKey = (item: any) => {
    const favId = getFavoriteItemId(item)
    const normalizedFavId = favId === undefined || favId === null || favId === '' ? 'no-fav' : favId

    return `${normalizedFavId}:${item?.symbol ?? ''}:${getFavoriteProduct(item)}`
}

const getFavoriteMembershipKey = (items: any[] = []) =>
    items
        .map((item) => getFavoriteItemKey(item))
        .sort()
        .join('|')

const getFavoriteFavIdOrderKey = (items: any[] = []) =>
    items.map((item) => String(getFavoriteItemId(item) ?? '')).join('|')

const getQuoteSnapshot = (item: any) => ({
    price: item?.price,
    lastPrice: item?.lastPrice,
    todaysChangePerc: item?.todaysChangePerc,
    changePct: item?.changePct,
})

const isSameQuoteSnapshot = (prev: any, next: any) =>
    prev?.price === next?.price &&
    prev?.lastPrice === next?.lastPrice &&
    prev?.todaysChangePerc === next?.todaysChangePerc &&
    prev?.changePct === next?.changePct

const mergeQuoteMap = (prevMap: Record<string, any>, latestItems: any[] = []) => {
    let changed = false
    const nextMap = { ...prevMap }

    latestItems.forEach((item) => {
        const key = getMarketQuoteKey(item)
        const nextQuote = getQuoteSnapshot(item)

        if (!isSameQuoteSnapshot(prevMap[key], nextQuote)) {
            nextMap[key] = nextQuote
            changed = true
        }
    })

    return changed ? nextMap : prevMap
}

const reconcileFavoriteItemsByStableOrder = (currentItems: any[] = [], latestItems: any[] = []) => {
    if (currentItems.length === 0) return latestItems

    const latestByKey = new Map(latestItems.map((item) => [getFavoriteItemKey(item), item]))
    const currentKeys = new Set(currentItems.map((item) => getFavoriteItemKey(item)))
    const retainedItems = currentItems
        .map((item) => latestByKey.get(getFavoriteItemKey(item)) ?? item)
        .filter((item) => latestByKey.has(getFavoriteItemKey(item)))
    const newItems = latestItems.filter((item) => !currentKeys.has(getFavoriteItemKey(item)))

    return [...retainedItems, ...newItems]
}

const mergeVisibleFavoriteOrderIntoFullList = (fullList: any[] = [], visibleList: any[] = []) => {
    if (visibleList.length >= fullList.length) return visibleList

    const visibleKeySet = new Set(visibleList.map((item) => getFavoriteItemKey(item)))
    const remainingItems = fullList.filter((item) => !visibleKeySet.has(getFavoriteItemKey(item)))

    return [...visibleList, ...remainingItems]
}

const isSortStateEmpty = (sortState: SortState | null | '' | undefined) => {
    if (!sortState) return true
    if (typeof sortState === 'string') return sortState === ''
    return !sortState.field && !sortState.order
}

export default function FavoritesContent({
    scrollEnabled = true,
    isActive = true,
    scene,
    list,
    loading,
    error,
    hasRequested = true,
    limit,
    activeCategory,
    activeCategoryConfig,
    sortState,
    onChangeCategory,
    onPressSortPrice,
    onPressSortChange,
    contentContainerStyle,
    onPressMore,
    onRetry,
    onCategoryTabsInteractionChange,
    onDragSortingChange,
    showCategoryTabs = true,
    shouldDisableItemPress,
}: Props) {
    const dispatch = useDispatch<AppDispatch>()
    const favoriteState = useSelector((state: RootState) => state.favorite)
    const isWsQuoteEnabled = useMarketWsQuoteEnabled()
    const { submitFavoriteItems, submittingFavorites } = useRequireLogin()
    const [recommendLoading, setRecommendLoading] = useState(false)
    const [recommendError, setRecommendError] = useState<string | null>(null)
    const [recommendRetryVersion, setRecommendRetryVersion] = useState(0)
    const [orderedList, setOrderedList] = useState(list)
    const [quoteMap, setQuoteMap] = useState<Record<string, any>>(() => mergeQuoteMap({}, list))
    const liveQuoteMap = useMiniTickerQuoteMap(
        orderedList,
        getMarketFavoriteQuoteKey,
        isWsQuoteEnabled,
        activeCategory,
    )
    const effectiveQuoteMap = isWsQuoteEnabled ? liveQuoteMap : quoteMap
    const [externalResetUnlockKey, setExternalResetUnlockKey] = useState('')
    const lastSyncedMembershipKeyRef = useRef('')
    const lastIncomingFavIdOrderKeyRef = useRef(getFavoriteFavIdOrderKey(list))
    const lastSortUnlockKeyRef = useRef('')
    const lastCategoryKeyRef = useRef(activeCategory)
    const shouldUseNextInterfaceOrderRef = useRef(false)
    const pendingDragFavIdOrderKeyRef = useRef('')
    const lastHandledOrderSyncVersionRef = useRef(0)
    const recommendRequestInFlightRef = useRef(false)
    const mountedRef = useRef(true)

    const hasFavoritesData = list.length > 0
    const hasRecommendData = favoriteState.recommendList.length > 0
    const hasResolvedFavoritesRequest = hasRequested && !loading && !error
    const defaultCategoryKey = activeCategoryConfig[0]?.key ?? 'all'
    const activeCategoryLabel =
        activeCategoryConfig.find((item) => item.key === activeCategory)?.label ?? activeCategory
    const emptyText =
        activeCategory === defaultCategoryKey
            ? t('market_empty_no_favorites')
            : t('market_empty_no_favorites_in_category', { category: activeCategoryLabel })
    const shouldShowRecommendGrid =
        activeCategory === defaultCategoryKey &&
        hasRecommendData &&
        hasResolvedFavoritesRequest &&
        !hasFavoritesData
    const shouldLoadRecommendFallback =
        activeCategory === defaultCategoryKey &&
        hasResolvedFavoritesRequest &&
        !hasFavoritesData &&
        !hasRecommendData
    const canDragSortFavorites =
        ENABLE_FAVORITE_DRAG_SORT &&
        isSortStateEmpty(sortState) &&
        hasFavoritesData &&
        list.length > 1
    const displayList = hasFavoritesData ? (orderedList.length > 0 ? orderedList : list) : list
    const visibleDisplayList =
        typeof limit === 'number' && limit > 0 ? displayList.slice(0, limit) : displayList
    const sortUnlockKey = `${sortState?.field ?? ''}:${sortState?.order ?? ''}`

    useEffect(() => {
        const syncVersion = favoriteState.favoriteOrderSyncVersion ?? 0
        const syncSourceScene = favoriteState.favoriteOrderSyncSourceScene

        if (
            !isActive ||
            syncVersion <= 0 ||
            syncVersion === lastHandledOrderSyncVersionRef.current ||
            !syncSourceScene ||
            syncSourceScene === scene
        ) {
            return
        }

        lastHandledOrderSyncVersionRef.current = syncVersion
        setExternalResetUnlockKey(`${syncSourceScene}:${syncVersion}`)
        pendingDragFavIdOrderKeyRef.current = ''
        shouldUseNextInterfaceOrderRef.current = false
        lastSyncedMembershipKeyRef.current = getFavoriteMembershipKey(list)
        lastIncomingFavIdOrderKeyRef.current = getFavoriteFavIdOrderKey(list)
        setOrderedList(list)
    }, [
        favoriteState.favoriteOrderSyncSourceScene,
        favoriteState.favoriteOrderSyncVersion,
        isActive,
        list,
        scene,
    ])

    useEffect(() => {
        if (!isWsQuoteEnabled) {
            setQuoteMap((prev) => mergeQuoteMap(prev, list))
        }

        const nextMembershipKey = getFavoriteMembershipKey(list)
        const nextFavIdOrderKey = getFavoriteFavIdOrderKey(list)
        const sortUnlockKeyChanged = lastSortUnlockKeyRef.current !== sortUnlockKey
        const categoryChanged = lastCategoryKeyRef.current !== activeCategory

        if (categoryChanged) {
            lastCategoryKeyRef.current = activeCategory
            shouldUseNextInterfaceOrderRef.current = true
            pendingDragFavIdOrderKeyRef.current = ''
        }

        if (sortUnlockKeyChanged) {
            lastSortUnlockKeyRef.current = sortUnlockKey
            shouldUseNextInterfaceOrderRef.current = true
            pendingDragFavIdOrderKeyRef.current = ''
        }

        if (shouldUseNextInterfaceOrderRef.current) {
            shouldUseNextInterfaceOrderRef.current = false
            lastSyncedMembershipKeyRef.current = nextMembershipKey
            lastIncomingFavIdOrderKeyRef.current = nextFavIdOrderKey
            setOrderedList(list)
            return
        }

        if (pendingDragFavIdOrderKeyRef.current) {
            if (nextFavIdOrderKey === pendingDragFavIdOrderKeyRef.current) {
                pendingDragFavIdOrderKeyRef.current = ''
                lastSyncedMembershipKeyRef.current = nextMembershipKey
                lastIncomingFavIdOrderKeyRef.current = nextFavIdOrderKey
                return
            }

            return
        }

        if (nextFavIdOrderKey !== lastIncomingFavIdOrderKeyRef.current) {
            lastIncomingFavIdOrderKeyRef.current = nextFavIdOrderKey
            lastSyncedMembershipKeyRef.current = nextMembershipKey
            setOrderedList(list)
            return
        }

        if (nextMembershipKey === lastSyncedMembershipKeyRef.current) {
            return
        }

        lastSyncedMembershipKeyRef.current = nextMembershipKey
        lastIncomingFavIdOrderKeyRef.current = nextFavIdOrderKey
        setOrderedList((prev) => reconcileFavoriteItemsByStableOrder(prev, list))
    }, [activeCategory, isWsQuoteEnabled, list, orderedList, scene, sortUnlockKey])

    const handleDragSortEnd = useCallback(
        async (nextVisibleList: any[]) => {
            const nextList = mergeVisibleFavoriteOrderIntoFullList(displayList, nextVisibleList)

            pendingDragFavIdOrderKeyRef.current = getFavoriteFavIdOrderKey(nextList)

            const ids = nextList
                .map((item) => getFavoriteItemId(item))
                .filter((id) => id !== undefined && id !== null && id !== '')

            if (ids.length !== nextList.length) {
                return
            }

            try {
                await dragSortFavorites({ ids })
                dispatch(bumpFavoriteSilentRefreshVersion())
                dispatch(emitFavoriteOrderSync(scene))
            } catch {
                pendingDragFavIdOrderKeyRef.current = ''
                lastSyncedMembershipKeyRef.current = getFavoriteMembershipKey(list)
                lastIncomingFavIdOrderKeyRef.current = getFavoriteFavIdOrderKey(list)
            }
        },
        [activeCategory, dispatch, displayList, list, scene],
    )

    useEffect(() => {
        mountedRef.current = true

        return () => {
            mountedRef.current = false
        }
    }, [])

    useEffect(() => {
        if (!shouldLoadRecommendFallback || recommendRequestInFlightRef.current) {
            return
        }

        const loadRecommendList = async () => {
            recommendRequestInFlightRef.current = true

            try {
                setRecommendError(null)
                setRecommendLoading(true)
                const recommendRes = await getFavoriteRecommendList()

                if (!mountedRef.current) return

                dispatch(setRecommendList(mapFavoriteRecommendItems(recommendRes.data.list ?? [])))
            } catch (fetchError: any) {
                if (mountedRef.current) {
                    setRecommendError(fetchError?.message || 'Failed to load recommendations')
                }
            } finally {
                recommendRequestInFlightRef.current = false

                if (mountedRef.current) {
                    setRecommendLoading(false)
                }
            }
        }

        loadRecommendList()
    }, [dispatch, recommendRetryVersion, shouldLoadRecommendFallback])

    const handleRetry = useCallback(() => {
        if (recommendError && shouldLoadRecommendFallback) {
            setRecommendError(null)
            setRecommendRetryVersion((prev) => prev + 1)
            return
        }

        onRetry?.()
    }, [onRetry, recommendError, shouldLoadRecommendFallback])

    if (shouldShowRecommendGrid) {
        return (
            <View
                style={[
                    scene === 'market' ? styles.marketContent : styles.homeRecommendContainer,
                    scene !== 'market' ? null : styles.fullHeight,
                ]}
            >
                <FavoriteRecommendGrid
                    title={scene === 'market' ? t('stonks_select_coin') : ''}
                    items={favoriteState.recommendList}
                    submitting={submittingFavorites}
                    onSubmit={(selectedItems: FavoriteBatchItem[]) => {
                        submitFavoriteItems(selectedItems, {
                            scene,
                            category: activeCategory,
                            sort: sortState,
                        })
                    }}
                    submitText={t('stonks_add_to_favorites')}
                />
            </View>
        )
    }

    if (shouldLoadRecommendFallback && recommendLoading) {
        return (
            <View
                style={[
                    scene === 'market' ? styles.marketContent : styles.homeRecommendContainer,
                    styles.recommendLoadingContainer,
                    scene !== 'market' ? null : styles.fullHeight,
                ]}
            >
                <ActivityIndicator color="#BCFF2F" />
            </View>
        )
    }

    return (
        <View style={[styles.fullHeight, scene === 'market' ? styles.marketContent : null]}>
            <MarketCategoryTabs
                value={activeCategory}
                options={activeCategoryConfig}
                onChange={onChangeCategory}
                onInteractionChange={onCategoryTabsInteractionChange}
            />

            <MarketList
                scrollEnabled={scrollEnabled}
                items={visibleDisplayList}
                quoteMap={effectiveQuoteMap}
                loading={loading}
                error={recommendError ?? error}
                hasRequested={hasRequested}
                limit={limit}
                mainTabKey="favorites"
                activeCategoryKey={activeCategory}
                sortUnlockKey={
                    externalResetUnlockKey
                        ? `${sortUnlockKey}:${externalResetUnlockKey}`
                        : sortUnlockKey
                }
                emptyText={emptyText}
                sortState={sortState}
                onPressSortPrice={onPressSortPrice}
                onPressSortChange={onPressSortChange}
                contentContainerStyle={contentContainerStyle}
                onPressMore={onPressMore}
                onRetry={handleRetry}
                showEmptyActionButton
                shouldDisableItemPress={shouldDisableItemPress}
                isFavoritesList
                dragSortEnabled={canDragSortFavorites}
                useNativeFavoriteDragSort={scene === 'market'}
                preserveVisualOrderOnDragEnd
                onDragSortingChange={onDragSortingChange}
                onDragSortEnd={handleDragSortEnd}
            />
        </View>
    )
}
