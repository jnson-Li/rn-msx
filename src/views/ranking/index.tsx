import React, { useEffect, useMemo } from 'react'
import { View } from 'react-native'
import { useDispatch } from 'react-redux'
import type { AppDispatch } from '@/store'
import MainSwipeTabsTabView from '@/components/market/MainSwipeTabsTabView'
import MarketCategoryTabs from '@/components/market/MarketCategoryTabs'
import MarketList from '@/components/market/MarketList'
import useMarketSceneState from '@/hooks/useMarketSceneState'
import useMarketPolling from '@/hooks/useMarketPolling'
import { setSceneActiveMainTab } from '@/store/slices/market-slice'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'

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
    const { t, i18n } = useTranslation()

    const routes = [
        { key: 'hot', title: t('swaptrade_market_segmentedctl_trending') },
        { key: 'gainers', title: t('stonks_top_gainers') },
        { key: 'losers', title: t('stonks_top_losers') },
        { key: 'new', title: t('chart_tooltip_triggerprice_lastprice') },
    ]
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
    }, [activeTab, i18n.language])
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
        <View className="flex-1 px-4 pt-2" style={{ paddingBottom: insets.bottom }}>
            <MainSwipeTabsTabView
                index={activeIndex}
                routes={routes}
                onIndexChange={(index) => setActiveTab(routes[index].key)}
                renderScene={renderScene}
                minHeight={400}
                fillHeight
            />
        </View>
    )
}
