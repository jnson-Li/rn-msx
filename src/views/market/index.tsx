import React, { useEffect, useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { useIsFocused } from '@react-navigation/native'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from '@/store'
import MainSwipeTabsTabView from '@/components/market/MainSwipeTabsTabView'
import MarketCategoryTabs from '@/components/market/MarketCategoryTabs'
import MarketList from '@/components/market/MarketList'
import FavoritesContent from '@/components/market/FavoritesContent'
import useMarketSceneState from '@/hooks/useMarketSceneState'
import useMarketPolling from '@/hooks/useMarketPolling'
import useFirstInstallFlag from '@/hooks/useFirstInstallFlag'
import { getFavoriteRecommendList } from '@/api/favorite'
import { markFavoritesLoaded, setRecommendList } from '@/store/slices/favorite-slice'
import { setSceneActiveMainTab } from '@/store/slices/market-slice'
import type { MarketMainTabKey } from '@/types/market'
import { useTranslation } from 'react-i18next'
import { scale, verticalScale } from '@/utils/size-matters'

interface Props {
    route?: {
        params?: {
            initialTab?: 'favorites' | 'spot' | 'futures'
        }
    }
}

const styles = StyleSheet.create({
    screenContainer: {
        flex: 1,
        paddingHorizontal: scale(16),
        paddingTop: verticalScale(16),
    },
    sceneContainer: {
        height: '100%',
    },
    favoritesContentContainer: {
        paddingBottom: verticalScale(140),
    },
})

export default function MarketScreen({ route }: Props) {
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
    } = useMarketSceneState('market')
    const { t } = useTranslation()
    const isFocused = useIsFocused()
    const favoriteState = useSelector((state: RootState) => state.favorite)

    const routes = useMemo<{ key: string; title: string }[]>(
        () =>
            [
                { key: 'favorites', title: t('swaptrade_market_item_favorites') },
                { key: 'spot', title: t('dela_spot') },
                { key: 'futures', title: t('trade_chart_function_filter_options_futures') },
            ].filter((item) => visibleMainTabs.includes(item.key)),
        [t, visibleMainTabs],
    )

    useFirstInstallFlag()

    useEffect(() => {
        const initialTab = route?.params?.initialTab
        if (initialTab) {
            dispatch(setSceneActiveMainTab({ scene: 'market', tab: initialTab }))
        }
    }, [dispatch, route?.params?.initialTab])

    useEffect(() => {
        const loadFavoriteData = async () => {
            try {
                const recommendRes = await getFavoriteRecommendList()

                dispatch(
                    setRecommendList(
                        (recommendRes.data.list ?? []).map((item, index) => ({
                            icon: item.icon ?? '',
                            symbol: item.symbol,
                            name: item.name ?? item.symbol,
                            quoteSymbol: '/USDT',
                            product: item.product,
                            type: Number(item.product ?? item.favoriteType ?? 1),
                            selected: index < 8,
                        })),
                    ),
                )
            } finally {
                dispatch(markFavoritesLoaded())
            }
        }

        loadFavoriteData()
    }, [dispatch])

    const activeIndex = useMemo(() => {
        const idx = routes.findIndex((item) => item.key === activeTab)
        return idx < 0 ? 0 : idx
    }, [activeTab, routes])

    const activeTabState = useMemo(() => getTabState(activeTab), [activeTab, getTabState])
    const defaultFavoriteCategoryKey =
        activeTab === 'favorites' ? (activeTabState.categoryConfig[0]?.key ?? 'all') : 'all'
    const shouldPausePollingForRecommendGrid =
        activeTab === 'favorites' &&
        activeTabState.category === defaultFavoriteCategoryKey &&
        favoriteState.favoritesLoaded &&
        favoriteState.favoriteSymbols.length === 0 &&
        activeTabState.cache.list.length === 0

    useMarketPolling({
        scene: 'market',
        tab: activeTab,
        category: activeCategory,
        sort: activeSort,
        enabled: isFocused && !shouldPausePollingForRecommendGrid,
        refreshInterval: 5000,
    })

    const renderScene = ({ route }: { route: { key: string; title: string } }) => {
        const sceneTab = route.key
        const tabState = getTabState(sceneTab)

        if (sceneTab === 'favorites') {
            return (
                <FavoritesContent
                    scene="market"
                    list={tabState.cache.list}
                    loading={tabState.cache.loading}
                    error={tabState.cache.error}
                    hasRequested={tabState.hasRequested}
                    activeCategory={tabState.category}
                    activeCategoryConfig={tabState.categoryConfig}
                    sortState={tabState.sort}
                    onChangeCategory={(category) => setActiveCategory(sceneTab, category)}
                    onPressSortPrice={() => toggleSortField(sceneTab, 'lastPrice')}
                    onPressSortChange={() => toggleSortField(sceneTab, 'changePct')}
                    contentContainerStyle={styles.favoritesContentContainer}
                />
            )
        }

        return (
            <View style={styles.sceneContainer}>
                <MarketCategoryTabs
                    value={tabState.category}
                    options={tabState.categoryConfig}
                    onChange={(category) => setActiveCategory(sceneTab, category)}
                />

                <MarketList
                    limit={10}
                    items={tabState.cache.list}
                    loading={tabState.cache.loading}
                    error={tabState.cache.error}
                    hasRequested={tabState.hasRequested}
                    activeCategoryKey={tabState.category}
                    sortState={tabState.sort}
                    onPressSortPrice={() => toggleSortField(sceneTab, 'lastPrice')}
                    onPressSortChange={() => toggleSortField(sceneTab, 'changePct')}
                />
            </View>
        )
    }

    return (
        <View style={styles.screenContainer}>
            {routes.length > 0 ? (
                <MainSwipeTabsTabView
                    index={activeIndex}
                    routes={routes}
                    onIndexChange={(index) => setActiveTab(routes[index].key)}
                    renderScene={renderScene}
                    minHeight={verticalScale(400)}
                    fillHeight
                    showIndicator={false}
                />
            ) : null}
        </View>
    )
}
