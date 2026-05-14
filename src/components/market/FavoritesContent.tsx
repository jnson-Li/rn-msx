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
    onCategoryTabsInteractionChange,
    onDragSortingChange,
    showCategoryTabs = true,
    shouldDisableItemPress,
}: Props) {
    const dispatch = useDispatch<AppDispatch>()
    const favoriteState = useSelector((state: RootState) => state.favorite)
    const { submitFavoriteItems, submittingFavorites } = useRequireLogin()
    const [recommendLoading, setRecommendLoading] = useState(false)
    const [hasTriedLoadRecommend, setHasTriedLoadRecommend] = useState(false)
    const [orderedList, setOrderedList] = useState(list)
    const [quoteMap, setQuoteMap] = useState<Record<string, any>>(() => mergeQuoteMap({}, list))
    const lastSyncedMembershipKeyRef = useRef('')
    const lastIncomingFavIdOrderKeyRef = useRef(getFavoriteFavIdOrderKey(list))
    const lastSortUnlockKeyRef = useRef('')
    const lastCategoryKeyRef = useRef(activeCategory)
    const shouldUseNextInterfaceOrderRef = useRef(false)
    const pendingDragFavIdOrderKeyRef = useRef('')
    const lastHandledOrderSyncVersionRef = useRef(0)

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
    const externalOrderSyncKey =
        favoriteState.favoriteOrderSyncSourceScene &&
        favoriteState.favoriteOrderSyncSourceScene !== scene
            ? `${favoriteState.favoriteOrderSyncSourceScene}:${favoriteState.favoriteOrderSyncVersion}`
            : ''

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

        console.log('[favorites sync][external reset]', {
            scene,
            syncSourceScene,
            syncVersion,
            incomingFavOrder: getFavoriteFavIdOrderKey(list),
        })
        lastHandledOrderSyncVersionRef.current = syncVersion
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
        setQuoteMap((prev) => mergeQuoteMap(prev, list))

        const nextMembershipKey = getFavoriteMembershipKey(list)
        const nextFavIdOrderKey = getFavoriteFavIdOrderKey(list)
        const sortUnlockKeyChanged = lastSortUnlockKeyRef.current !== sortUnlockKey
        const categoryChanged = lastCategoryKeyRef.current !== activeCategory

        console.log('[favorites sync][effect start]', {
            scene,
            activeCategory,
            sortUnlockKey,
            incomingFavOrder: nextFavIdOrderKey,
            orderedFavOrder: getFavoriteFavIdOrderKey(orderedList),
            pendingFavOrder: pendingDragFavIdOrderKeyRef.current,
            categoryChanged,
            sortUnlockKeyChanged,
            shouldUseNextInterfaceOrder: shouldUseNextInterfaceOrderRef.current,
        })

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
            console.log('[favorites sync][use interface order]', {
                scene,
                activeCategory,
                nextFavIdOrderKey,
            })
            shouldUseNextInterfaceOrderRef.current = false
            lastSyncedMembershipKeyRef.current = nextMembershipKey
            lastIncomingFavIdOrderKeyRef.current = nextFavIdOrderKey
            setOrderedList(list)
            return
        }

        if (pendingDragFavIdOrderKeyRef.current) {
            if (nextFavIdOrderKey === pendingDragFavIdOrderKeyRef.current) {
                console.log('[favorites sync][pending matched]', {
                    scene,
                    activeCategory,
                    nextFavIdOrderKey,
                })
                pendingDragFavIdOrderKeyRef.current = ''
                lastSyncedMembershipKeyRef.current = nextMembershipKey
                lastIncomingFavIdOrderKeyRef.current = nextFavIdOrderKey
                return
            }

            console.log('[favorites sync][pending block]', {
                scene,
                activeCategory,
                nextFavIdOrderKey,
                pendingFavIdOrderKey: pendingDragFavIdOrderKeyRef.current,
            })
            return
        }

        if (nextFavIdOrderKey !== lastIncomingFavIdOrderKeyRef.current) {
            console.log('[favorites sync][incoming order changed]', {
                scene,
                activeCategory,
                prevIncomingFavOrder: lastIncomingFavIdOrderKeyRef.current,
                nextFavIdOrderKey,
            })
            lastIncomingFavIdOrderKeyRef.current = nextFavIdOrderKey
            lastSyncedMembershipKeyRef.current = nextMembershipKey
            setOrderedList(list)
            return
        }

        if (nextMembershipKey === lastSyncedMembershipKeyRef.current) {
            console.log('[favorites sync][membership unchanged]', {
                scene,
                activeCategory,
                nextMembershipKey,
            })
            return
        }

        console.log('[favorites sync][reconcile stable order]', {
            scene,
            activeCategory,
            nextMembershipKey,
            prevMembershipKey: lastSyncedMembershipKeyRef.current,
        })
        lastSyncedMembershipKeyRef.current = nextMembershipKey
        lastIncomingFavIdOrderKeyRef.current = nextFavIdOrderKey
        setOrderedList((prev) => reconcileFavoriteItemsByStableOrder(prev, list))
    }, [activeCategory, list, orderedList, scene, sortUnlockKey])

    const handleDragSortEnd = useCallback(
        async (nextVisibleList: any[]) => {
            const nextList = mergeVisibleFavoriteOrderIntoFullList(displayList, nextVisibleList)

            console.log('[favorites drag][submit start]', {
                scene,
                activeCategory,
                currentFavOrder: getFavoriteFavIdOrderKey(displayList),
                nextFavOrder: getFavoriteFavIdOrderKey(nextList),
                visibleLength: nextVisibleList.length,
                fullLength: nextList.length,
            })
            pendingDragFavIdOrderKeyRef.current = getFavoriteFavIdOrderKey(nextList)

            const ids = nextList
                .map((item) => getFavoriteItemId(item))
                .filter((id) => id !== undefined && id !== null && id !== '')

            if (ids.length !== nextList.length) {
                console.warn('[favorite dragSort] missing fav_id in list item')
                return
            }

            try {
                const res = await dragSortFavorites({ ids })
                console.log('[favorites drag][submit success]', {
                    scene,
                    activeCategory,
                    pendingFavOrder: pendingDragFavIdOrderKeyRef.current,
                    response: res,
                })
                dispatch(bumpFavoriteSilentRefreshVersion())
                dispatch(emitFavoriteOrderSync(scene))
            } catch (dragSortError) {
                console.error('Failed to save favorite drag sort:', dragSortError)
                console.log('[favorites drag][submit failure]', {
                    scene,
                    activeCategory,
                    pendingFavOrder: pendingDragFavIdOrderKeyRef.current,
                })
                pendingDragFavIdOrderKeyRef.current = ''
                lastSyncedMembershipKeyRef.current = getFavoriteMembershipKey(list)
                lastIncomingFavIdOrderKeyRef.current = getFavoriteFavIdOrderKey(list)
            }
        },
        [activeCategory, dispatch, displayList, list, scene],
    )

    useEffect(() => {
        if (!shouldLoadRecommendFallback || recommendLoading || hasTriedLoadRecommend) {
            return
        }

        let cancelled = false

        const loadRecommendList = async () => {
            try {
                setRecommendLoading(true)
                const recommendRes = await getFavoriteRecommendList()

                if (cancelled) return

                dispatch(setRecommendList(mapFavoriteRecommendItems(recommendRes.data.list ?? [])))
            } catch (fetchError) {
                console.error('Failed to load favorite recommend list:', fetchError)
            } finally {
                if (!cancelled) {
                    setRecommendLoading(false)
                    setHasTriedLoadRecommend(true)
                }
            }
        }

        loadRecommendList()

        return () => {
            cancelled = true
        }
    }, [dispatch, hasTriedLoadRecommend, recommendLoading, shouldLoadRecommendFallback])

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
                quoteMap={quoteMap}
                loading={loading}
                error={error}
                hasRequested={hasRequested}
                limit={limit}
                activeCategoryKey={activeCategory}
                sortUnlockKey={
                    externalOrderSyncKey ? `${sortUnlockKey}:${externalOrderSyncKey}` : sortUnlockKey
                }
                emptyText={emptyText}
                sortState={sortState}
                onPressSortPrice={onPressSortPrice}
                onPressSortChange={onPressSortChange}
                contentContainerStyle={contentContainerStyle}
                onPressMore={onPressMore}
                showEmptyActionButton
                shouldDisableItemPress={shouldDisableItemPress}
                isFavoritesList
                dragSortEnabled={canDragSortFavorites}
                preserveVisualOrderOnDragEnd
                onDragSortingChange={onDragSortingChange}
                onDragSortEnd={handleDragSortEnd}
            />
        </View>
    )
}
