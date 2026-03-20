import React, { useEffect, useMemo } from 'react'
import { ScrollView, View } from 'react-native'
import { useDispatch } from 'react-redux'
import type { AppDispatch } from '@/store'
import MainSwipeTabs from '@/components/market/MainSwipeTabs'
import MarketCategoryTabs from '@/components/market/MarketCategoryTabs'
import MarketList from '@/components/market/MarketList'
import FavoritesContent from '@/components/market/FavoritesContent'
import useMarketSceneState from '@/hooks/useMarketSceneState'
import useMarketPolling from '@/hooks/useMarketPolling'
import useFirstInstallFlag from '@/hooks/useFirstInstallFlag'
import { getFavoriteRecommendList, getUserFavorites } from '@/api/favorite'
import { setRecommendList, replaceFavoriteSymbols } from '@/store/slices/favorite-slice'
import { setSceneActiveMainTab } from '@/store/slices/market-slice'

const routes = [
    { key: 'favorites', title: 'Favorites' },
    { key: 'spot', title: 'Spot' },
    { key: 'futures', title: 'Futures' },
]

interface Props {
    route?: {
        params?: {
            initialTab?: 'favorites' | 'spot' | 'futures'
        }
    }
}

export default function MarketScreen({ route }: Props) {
    const dispatch = useDispatch<AppDispatch>()
    const {
        activeTab,
        activeCategory,
        activeSort,
        activeCategoryConfig,
        activeCache,
        setActiveTab,
        setActiveCategory,
        toggleSortField,
    } = useMarketSceneState('market')

    useFirstInstallFlag()

    useEffect(() => {
        const initialTab = route?.params?.initialTab
        if (initialTab) {
            dispatch(setSceneActiveMainTab({ scene: 'market', tab: initialTab }))
        }
    }, [dispatch, route?.params?.initialTab])

    useEffect(() => {
        const loadFavoriteData = async () => {
            const recommendRes = await getFavoriteRecommendList()
            dispatch(
                setRecommendList(
                    (recommendRes.data.list ?? []).map((item) => ({
                        ...item,
                        selected: true,
                    })),
                ),
            )

            const favoritesRes = await getUserFavorites()
            dispatch(replaceFavoriteSymbols(favoritesRes.data.symbols ?? []))
        }

        loadFavoriteData()
    }, [dispatch])

    useMarketPolling({
        scene: 'market',
        tab: activeTab,
        category: activeCategory,
        sort: activeSort,
        enabled: true,
        refreshInterval: 5000,
    })

    const activeIndex = useMemo(() => {
        const idx = routes.findIndex((item) => item.key === activeTab)
        return idx < 0 ? 0 : idx
    }, [activeTab])

    const renderScene = ({ route }: { route: { key: string; title: string } }) => {
        const sceneTab = route.key
        if (sceneTab === 'favorites') {
            return (
                <FavoritesContent
                    scene="market"
                    list={activeCache.list}
                    loading={activeCache.loading}
                    error={activeCache.error}
                    activeCategory={activeCategory}
                    activeCategoryConfig={activeCategoryConfig}
                    sortState={activeSort}
                    onChangeCategory={(category) => setActiveCategory(sceneTab, category)}
                    onPressSortPrice={() => toggleSortField(sceneTab, 'lastPrice')}
                    onPressSortChange={() => toggleSortField(sceneTab, 'changePct')}
                    contentContainerStyle={{ paddingBottom: 140 }}
                />
            )
        }

        return (
            <View className="flex-1 bg-black">
                <MarketCategoryTabs
                    value={activeCategory}
                    options={activeCategoryConfig}
                    onChange={(category) => setActiveCategory(sceneTab, category)}
                />

                <MarketList
                    items={activeCache.list}
                    loading={activeCache.loading}
                    error={activeCache.error}
                    sortState={activeSort}
                    onPressSortPrice={() => toggleSortField(sceneTab, 'lastPrice')}
                    onPressSortChange={() => toggleSortField(sceneTab, 'changePct')}
                />
            </View>
        )
    }

    return (
        <View className="flex-1 px-4 pt-4 bg-black">
            <MainSwipeTabs
                tabHeight={600}
                index={activeIndex}
                routes={routes}
                onIndexChange={(index) => setActiveTab(routes[index].key)}
                renderScene={renderScene}
                tabBarTheme={{
                    showIndicator: false,
                }}
            />
        </View>
    )
}
