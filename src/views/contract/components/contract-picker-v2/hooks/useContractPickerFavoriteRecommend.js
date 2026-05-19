import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { addUserFavorites, getFavoriteRecommendList } from '@/api/favorite'
import { setRecommendList } from '@/store/slices/favorite-slice'
import { setPendingAddFavoritesAction } from '@/store/slices/pending-action-slice'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { syncFavoriteMarketList } from '@/utils/syncFavoriteMarketList'

const normalizeFavoriteItems = (items = []) => {
    const uniqueItems = new Map()

    items.forEach((item) => {
        const symbol = item?.symbol
        if (!symbol) return

        const type = Number(item?.type ?? 1)
        const uniqueKey = `${symbol}:${type}`

        if (!uniqueItems.has(uniqueKey)) {
            uniqueItems.set(uniqueKey, { symbol, type })
        }
    })

    return Array.from(uniqueItems.values())
}

const mapFavoriteRecommendItems = (list = []) =>
    list.map((item, index) => ({
        icon: item.icon ?? '',
        symbol: item.symbol,
        name: item.name ?? item.symbol,
        quoteSymbol: '/USDT',
        product: item.product,
        type: Number(item.product ?? item.favoriteType ?? 1),
        selected: index < 8,
    }))

/** 自选 Tab「全部」为空时：加载推荐列表、批量添加收藏（对齐行情 FavoritesContent） */
export default function useContractPickerFavoriteRecommend({
    primaryTab,
    activeCategory,
    keyword,
    loading,
    error,
    rawListLength,
    enabled,
    sortState,
    onAdded,
    onCloseBeforeLogin,
}) {
    const dispatch = useDispatch()
    const recommendList = useSelector((state) => state.favorite.recommendList)
    const { requireLogin } = useRequireLogin()
    const [recommendLoading, setRecommendLoading] = useState(false)
    const [hasTriedLoadRecommend, setHasTriedLoadRecommend] = useState(false)
    const [submittingFavorites, setSubmittingFavorites] = useState(false)

    const isFavoritesAllTab =
        primaryTab === 'favorites' && activeCategory === 'all' && !String(keyword ?? '').trim()
    const hasResolvedFavoritesRequest = enabled && !loading && !error
    const hasFavoritesData = rawListLength > 0
    const hasRecommendData = recommendList.length > 0

    const shouldShowRecommendGrid =
        isFavoritesAllTab && hasResolvedFavoritesRequest && !hasFavoritesData && hasRecommendData

    const shouldLoadRecommendFallback =
        isFavoritesAllTab && hasResolvedFavoritesRequest && !hasFavoritesData && !hasRecommendData

    const shouldHideCategoryFilters =
        isFavoritesAllTab && hasResolvedFavoritesRequest && !hasFavoritesData

    useEffect(() => {
        if (!shouldLoadRecommendFallback || recommendLoading || hasTriedLoadRecommend) {
            return undefined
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

    const submitRecommendFavorites = useCallback(
        (selectedItems) => {
            const normalizedItems = normalizeFavoriteItems(selectedItems)
            if (!normalizedItems.length) return

            const favoriteListParams = {
                scene: 'market',
                category: activeCategory,
                sort: sortState,
            }

            requireLogin(
                async () => {
                    try {
                        setSubmittingFavorites(true)
                        await addUserFavorites({ items: normalizedItems })
                        await Promise.all(
                            ['home', 'market'].map((scene) =>
                                syncFavoriteMarketList(dispatch, {
                                    ...favoriteListParams,
                                    scene,
                                }),
                            ),
                        )
                        await onAdded?.()
                    } catch (submitError) {
                        console.error('Failed to batch add favorites:', submitError)
                    } finally {
                        setSubmittingFavorites(false)
                    }
                },
                { stack: 'ContractPage' },
                () => {
                    dispatch(
                        setPendingAddFavoritesAction({
                            items: normalizedItems,
                            favoriteListParams,
                        }),
                    )
                    onCloseBeforeLogin?.()
                    return new Promise((resolve) => setTimeout(resolve, 350))
                },
            )
        },
        [activeCategory, dispatch, onAdded, onCloseBeforeLogin, requireLogin, sortState],
    )

    return {
        recommendList,
        recommendLoading,
        submittingFavorites,
        shouldShowRecommendGrid,
        shouldLoadRecommendFallback,
        shouldHideCategoryFilters,
        submitRecommendFavorites,
    }
}
