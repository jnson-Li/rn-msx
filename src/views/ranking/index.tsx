import React, { useEffect, useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { useIsFocused } from '@react-navigation/native'
import { useDispatch } from 'react-redux'
import type { AppDispatch } from '@/store'
import MainSwipeTabsTabView from '@/components/market/MainSwipeTabsTabView'
import MarketCategoryTabs from '@/components/market/MarketCategoryTabs'
import MarketList from '@/components/market/MarketList'
import useMarketSceneState from '@/hooks/useMarketSceneState'
import useMarketPolling from '@/hooks/useMarketPolling'
import { setSceneActiveCategory, setSceneActiveMainTab } from '@/store/slices/market-slice'
import type { RankingMainTabKey } from '@/types/market'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { scale, verticalScale } from '@/utils/size-matters'

interface Props {
    route?: {
        params?: {
            initialTab?: 'hot' | 'gainers' | 'losers' | 'new'
            initialCategory?: string
        }
    }
}

const styles = StyleSheet.create({
    screenContainer: {
        flex: 1,
        paddingHorizontal: scale(16),
        paddingTop: verticalScale(8),
    },
    sceneContainer: {
        height: '100%',
    },
})

export default function RankingScreen({ route }: Props) {
    const dispatch = useDispatch<AppDispatch>()
    const {
        activeTab,
        activeCategory,
        activeSort,
        visibleMainTabs,
        getTabState,
        setActiveTab,
        setActiveCategory,
        toggleSortField,
    } = useMarketSceneState('ranking')
    const { t } = useTranslation()
    const isFocused = useIsFocused()

    const routes = useMemo<{ key: string; title: string }[]>(
        () =>
            [
                { key: 'hot', title: t('swaptrade_market_segmentedctl_trending') },
                { key: 'gainers', title: t('stonks_top_gainers') },
                { key: 'losers', title: t('stonks_top_losers') },
                { key: 'new', title: t('stonks_new_coin_ranking') },
            ].filter((item) => visibleMainTabs.includes(item.key)),
        [t, visibleMainTabs],
    )
    useEffect(() => {
        const initialTab = route?.params?.initialTab
        if (initialTab) {
            dispatch(setSceneActiveMainTab({ scene: 'ranking', tab: initialTab }))
        }
    }, [dispatch, route?.params?.initialTab])

    useEffect(() => {
        const initialTab = route?.params?.initialTab
        const initialCategory = route?.params?.initialCategory

        if (initialTab && initialCategory) {
            dispatch(
                setSceneActiveCategory({
                    scene: 'ranking',
                    tab: initialTab,
                    category: initialCategory,
                }),
            )
        }
    }, [dispatch, route?.params?.initialCategory, route?.params?.initialTab])

    useMarketPolling({
        scene: 'ranking',
        tab: activeTab,
        category: activeCategory,
        sort: activeSort,
        enabled: isFocused,
        refreshInterval: 5000,
    })

    const activeIndex = useMemo(() => {
        const idx = routes.findIndex((item) => item.key === activeTab)
        return idx < 0 ? 0 : idx
    }, [activeTab, routes])
    const insets = useSafeAreaInsets()
    const renderScene = ({ route }: { route: { key: string; title: string } }) => {
        const sceneTab = route.key
        const tabState = getTabState(sceneTab)

        return (
            <View style={styles.sceneContainer}>
                <MarketCategoryTabs
                    value={tabState.category}
                    options={tabState.categoryConfig}
                    onChange={(category) => setActiveCategory(sceneTab, category)}
                />

                <MarketList
                    items={tabState.cache.list}
                    loading={tabState.cache.loading}
                    error={tabState.cache.error}
                    hasRequested={tabState.hasRequested}
                    limit={10}
                    activeCategoryKey={tabState.category}
                    sortState={tabState.sort}
                    onPressSortPrice={() => toggleSortField(sceneTab, 'lastPrice')}
                    onPressSortChange={() => toggleSortField(sceneTab, 'changePct')}
                />
            </View>
        )
    }

    return (
        <View style={[styles.screenContainer, { paddingBottom: insets.bottom }]}>
            {routes.length > 0 ? (
                <MainSwipeTabsTabView
                    index={activeIndex}
                    routes={routes}
                    onIndexChange={(index) => setActiveTab(routes[index].key)}
                    renderScene={renderScene}
                    minHeight={verticalScale(400)}
                    fillHeight
                />
            ) : null}
        </View>
    )
}
