import React from 'react'
import { View } from 'react-native'
import type { SortState } from '@/types/market'
import FavoriteRecommendGrid from './FavoriteRecommendGrid'
import MarketCategoryTabs from './MarketCategoryTabs'
import MarketList from './MarketList'
import useAuthInterceptAction from '@/hooks/useAuthInterceptAction'
import { useSelector } from 'react-redux'
import type { RootState } from '@/store'

interface Props {
    scrollEnabled?: boolean
    scene: 'home' | 'market'
    list: any[]
    loading: boolean
    error: string | null
    limit?: number
    activeCategory: string
    activeCategoryConfig: { key: string; label: string }[]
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
    limit,
    activeCategory,
    activeCategoryConfig,
    sortState,
    onChangeCategory,
    onPressSortPrice,
    onPressSortChange,
    contentContainerStyle,
}: Props) {
    const favoriteState = useSelector((state: RootState) => state.favorite)
    const { interceptAddFavorites, submittingFavorites } = useAuthInterceptAction()

    // 核心改动：只根据“接口是否有返回数据”判断显示列表还是推荐自选
    const hasFavoritesData = list.length > 0

    if (!hasFavoritesData && !loading) {
        return (
            <View style={{ height: scene === 'market' ? '100%' : 420 }}>
                <FavoriteRecommendGrid
                    title={scene === 'market' ? 'Select currency' : ''}
                    items={favoriteState.recommendList}
                    submitting={submittingFavorites}
                    onSubmit={() => {
                        const selectedSymbols = favoriteState.recommendList
                            .filter((item) => item.selected)
                            .map((item) => item.symbol)

                        interceptAddFavorites(selectedSymbols)
                    }}
                    submitText="Add to Favorites"
                />
            </View>
        )
    }

    return (
        <View style={{ height: scene === 'market' ? '100%' : 'auto' }}>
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
                limit={limit}
                sortState={sortState}
                onPressSortPrice={onPressSortPrice}
                onPressSortChange={onPressSortChange}
            />
        </View>
    )
}
