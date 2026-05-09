import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from '@/store'
import { dragSortFavorites, getFavoriteRecommendList } from '@/api/favorite'
import { bumpFavoriteSilentRefreshVersion, setRecommendList } from '@/store/slices/favorite-slice'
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
    },
    recommendLoadingContainer: {
        alignItems: 'center',
        justifyContent: 'center',
    },
})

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

const getFavoriteOrderKey = (items: any[] = []) =>
    items.map((item) => getFavoriteItemKey(item)).join('|')

const mergeFavoriteItemsByCurrentOrder = (currentItems: any[] = [], latestItems: any[] = []) => {
    const latestByKey = new Map(latestItems.map((item) => [getFavoriteItemKey(item), item]))

    return currentItems.map((item) => latestByKey.get(getFavoriteItemKey(item)) ?? item)
}

const isSortStateEmpty = (sortState: SortState | null | '' | undefined) => {
    if (!sortState) return true
    if (typeof sortState === 'string') return sortState === ''
    return !sortState.field && !sortState.order
}

export default function FavoritesContent({
    scrollEnabled = true,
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
    const lastSyncedOrderKeyRef = useRef('')
    const pendingDragOrderKeyRef = useRef('')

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
        isSortStateEmpty(sortState) && hasFavoritesData && list.length > 1 && !loading
    const displayList = canDragSortFavorites ? orderedList : list

    useEffect(() => {
        const nextOrderKey = getFavoriteOrderKey(list)
        if (nextOrderKey === lastSyncedOrderKeyRef.current) {
            setOrderedList((prev) => mergeFavoriteItemsByCurrentOrder(prev, list))
            return
        }

        if (nextOrderKey === pendingDragOrderKeyRef.current) {
            pendingDragOrderKeyRef.current = ''
            lastSyncedOrderKeyRef.current = nextOrderKey
            setOrderedList((prev) => mergeFavoriteItemsByCurrentOrder(prev, list))
            return
        }

        lastSyncedOrderKeyRef.current = nextOrderKey
        setOrderedList(list)
    }, [list])

    const handleDragSortEnd = useCallback(
        async (nextList: any[]) => {
            pendingDragOrderKeyRef.current = getFavoriteOrderKey(nextList)

            const ids = nextList
                .map((item) => getFavoriteItemId(item))
                .filter((id) => id !== undefined && id !== null && id !== '')

            if (ids.length !== nextList.length) {
                console.warn('[favorite dragSort] missing fav_id in list item')
                return
            }

            try {
                const res = await dragSortFavorites({ ids })
                console.log('[ res拖动返回 ] >', res)
                dispatch(bumpFavoriteSilentRefreshVersion())
            } catch (dragSortError) {
                console.error('Failed to save favorite drag sort:', dragSortError)
                pendingDragOrderKeyRef.current = ''
                lastSyncedOrderKeyRef.current = getFavoriteOrderKey(list)
            }
        },
        [dispatch, list],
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
                items={displayList}
                loading={loading}
                error={error}
                hasRequested={hasRequested}
                limit={limit}
                activeCategoryKey={activeCategory}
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
