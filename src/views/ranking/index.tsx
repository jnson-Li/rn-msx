import React, { useCallback, useMemo, useRef } from 'react'
import { StyleSheet, View } from 'react-native'
import { useIsFocused } from '@react-navigation/native'
import MainSwipeTabsTabView from '@/components/market/MainSwipeTabsTabView'
import MarketCategoryTabs from '@/components/market/MarketCategoryTabs'
import MarketList from '@/components/market/MarketList'
import useMarketSceneState from '@/hooks/useMarketSceneState'
import useMarketPolling from '@/hooks/useMarketPolling'
import type { RankingMainTabKey } from '@/types/market'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

const styles = StyleSheet.create({
    screenContainer: {
        flex: 1,
        paddingTop: proportionalVerticalScale(10),
    },
    sceneContainer: {
        height: '100%',
        paddingHorizontal: proportionalScale(16),
    },
})

export default function RankingScreen() {
    const isTabSwipingRef = useRef(false)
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
                { key: 'new', title: t('stonks_new_coin_ranking') },
                { key: 'gainers', title: t('stonks_top_gainers') },
                { key: 'losers', title: t('stonks_top_losers') },
            ].filter((item) => visibleMainTabs.includes(item.key)),
        [t, visibleMainTabs],
    )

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
    const shouldDisableMarketItemPress = useCallback(() => isTabSwipingRef.current, [])
    const handleSwipeStateChange = useCallback((swiping: boolean) => {
        isTabSwipingRef.current = swiping
    }, [])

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
                    shouldDisableItemPress={shouldDisableMarketItemPress}
                />
            </View>
        )
    }

    return (
        <View style={[styles.screenContainer, { paddingBottom: insets.bottom }]}>
            {routes.length > 0 ? (
                <MainSwipeTabsTabView
                    tabBarContentContainerStyle={{
                        paddingHorizontal: proportionalScale(16),
                    }}
                    index={activeIndex}
                    routes={routes}
                    onIndexChange={(index) => setActiveTab(routes[index].key)}
                    renderScene={renderScene}
                    minHeight={proportionalVerticalScale(420)}
                    fillHeight
                    onSwipeStateChange={handleSwipeStateChange}
                />
            ) : null}
        </View>
    )
}
