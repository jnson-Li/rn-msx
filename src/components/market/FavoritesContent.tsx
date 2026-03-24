import React from 'react'
import { View } from 'react-native'
import { AnyIfEmpty, useSelector } from 'react-redux'
import type { RootState } from '@/store'
import type { LocalizedMarketCategoryItem, SortState } from '@/types/market'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import FavoriteRecommendGrid from './FavoriteRecommendGrid'
import MarketCategoryTabs from './MarketCategoryTabs'
import MarketList from './MarketList'
import { t } from 'i18next'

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
    onPressViewMore?: () => void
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
}: Props) {
    const favoriteState = useSelector((state: RootState) => state.favorite)
    const { submitFavoriteItems, submittingFavorites } = useRequireLogin()

    const hasFavoritesData = list.length > 0
    const defaultCategoryKey = activeCategoryConfig[0]?.key ?? 'all'
    const activeCategoryLabel =
        activeCategoryConfig.find((item) => item.key === activeCategory)?.label ?? activeCategory
    const emptyText =
        activeCategory === defaultCategoryKey
            ? t('market_empty_no_favorites')
            : t('market_empty_no_favorites_in_category', { category: activeCategoryLabel })
    const shouldShowRecommendGrid =
        activeCategory === defaultCategoryKey &&
        favoriteState.favoritesLoaded &&
        favoriteState.favoriteSymbols.length === 0 &&
        !loading &&
        !hasFavoritesData

    if (shouldShowRecommendGrid) {
        return (
            <View style={{ height: scene === 'market' ? '100%' : 420 }}>
                <FavoriteRecommendGrid
                    title={scene === 'market' ? t('stonks_select_coin') : ''}
                    items={favoriteState.recommendList}
                    submitting={submittingFavorites}
                    onSubmit={() => {
                        const selectedItems = favoriteState.recommendList
                            .filter((item: any) => item.selected)
                            .map((item) => ({
                                symbol: item.symbol,
                                type: item.type,
                            }))

                        submitFavoriteItems(selectedItems)
                    }}
                    submitText={t('stonks_add_to_favorites')}
                />
            </View>
        )
    }

    return (
        <View style={{ height: '100%' }}>
            <MarketCategoryTabs
                value={activeCategory}
                options={activeCategoryConfig}
                onChange={onChangeCategory}
            />

            <MarketList
                scrollEnabled={scrollEnabled}
                items={list}
                loading={loading}
                error={error}
                hasRequested={hasRequested}
                limit={limit}
                activeCategoryKey={activeCategory}
                emptyText={emptyText}
                sortState={sortState}
                onPressSortPrice={onPressSortPrice}
                onPressSortChange={onPressSortChange}
            />
        </View>
    )
}
