import React, { useEffect, useMemo } from 'react'
import { ScrollView, View } from 'react-native'
import { useDispatch } from 'react-redux'
import type { AppDispatch } from '@/store'
import MainSwipeTabs from '@/components/market/MainSwipeTabs'
import MarketCategoryTabs from '@/components/market/MarketCategoryTabs'
import MarketList from '@/components/market/MarketList'
import useMarketSceneState from '@/hooks/useMarketSceneState'
import useMarketPolling from '@/hooks/useMarketPolling'
import { setSceneActiveMainTab } from '@/store/slices/market-slice'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const routes = [
    { key: 'hot', title: 'Hot' },
    { key: 'gainers', title: 'Gainers' },
    { key: 'losers', title: 'Losers' },
    { key: 'new', title: 'New' },
]

interface Props {
    route?: {
        params?: {
            initialTab?: 'hot' | 'gainers' | 'losers' | 'new'
        }
    }
}

export default function RankingScreen({ route }: Props) {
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
    } = useMarketSceneState('ranking')

    useEffect(() => {
        const initialTab = route?.params?.initialTab
        if (initialTab) {
            dispatch(setSceneActiveMainTab({ scene: 'ranking', tab: initialTab }))
        }
    }, [dispatch, route?.params?.initialTab])

    useMarketPolling({
        scene: 'ranking',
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
    const insets = useSafeAreaInsets()
    const renderScene = ({ route }: { route: { key: string; title: string } }) => {
        const sceneTab = route.key

        return (
            <View style={{ height: '100%' }}>
                <MarketCategoryTabs
                    value={activeCategory}
                    options={activeCategoryConfig}
                    onChange={(category) => setActiveCategory(sceneTab, category)}
                />

                <MarketList
                    items={activeCache.list}
                    loading={activeCache.loading}
                    error={activeCache.error}
                    limit={50}
                    sortState={activeSort}
                    onPressSortPrice={() => toggleSortField(sceneTab, 'lastPrice')}
                    onPressSortChange={() => toggleSortField(sceneTab, 'changePct')}
                />
            </View>
        )
    }

    return (
        <View className="flex-1 px-4 pt-4" style={{ paddingBottom: insets.bottom }}>
            <MainSwipeTabs
                index={activeIndex}
                routes={routes}
                onIndexChange={(index) => setActiveTab(routes[index].key)}
                renderScene={renderScene}
                minHeight={400}
            />
        </View>
    )
}
