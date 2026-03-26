import React, { useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { useIsFocused } from '@react-navigation/native'
import { useSelector } from 'react-redux'
import MainStaticTabs from './MainStaticTabs'
import MarketCategoryTabs from './MarketCategoryTabs'
import MarketList from './MarketList'
import FavoritesContent from './FavoritesContent'
import useMarketSceneState from '@/hooks/useMarketSceneState'
import useMarketPolling from '@/hooks/useMarketPolling'
import type { RootState } from '@/store'
import type { HomeMainTabKey } from '@/types/market'
import { useTranslation } from 'react-i18next'
import AppButton from '../AppButton'
import { moderateScale, verticalScale } from '@/utils/size-matters'

interface Props {
    onPressViewMoreFavorites?: () => void
    onPressViewMoreRanking?: (tab: Exclude<HomeMainTabKey, 'favorites'>, category: string) => void
}

const styles = StyleSheet.create({
    sceneContainer: {
        height: '100%',
    },
    favoritesContentContainer: {
        paddingBottom: verticalScale(24),
    },
    footerButton: {
        marginTop: verticalScale(16),
    },
    footerButtonText: {
        fontSize: Math.max(14, moderateScale(14, 0.25)),
        lineHeight: Math.max(20, moderateScale(20, 0.2)),
    },
})

export default function HomeMarketSection({
    onPressViewMoreFavorites,
    onPressViewMoreRanking,
}: Props) {
    const {
        activeTab,
        activeCategory,
        activeCategoryConfig,
        activeSort,
        activeCache,
        visibleMainTabs,
        getTabState,
        setActiveTab,
        setActiveCategory,
        toggleSortField,
    } = useMarketSceneState('home')
    const { t } = useTranslation()
    const isFocused = useIsFocused()
    const favoriteState = useSelector((state: RootState) => state.favorite)

    const homeRoutes = useMemo<{ key: string; title: string }[]>(
        () =>
            [
                { key: 'hot', title: t('swaptrade_market_segmentedctl_trending') },
                { key: 'favorites', title: t('swaptrade_market_item_favorites') },
                { key: 'gainers', title: t('stonks_top_gainers') },
                { key: 'losers', title: t('stonks_top_losers') },
                { key: 'new', title: t('stonks_new_coin_ranking') },
            ].filter((item) => visibleMainTabs.includes(item.key)),
        [t, visibleMainTabs],
    )

    const activeIndex = useMemo(() => {
        const idx = homeRoutes.findIndex((item) => item.key === activeTab)
        return idx < 0 ? 0 : idx
    }, [activeTab, homeRoutes])

    const defaultFavoriteCategoryKey =
        activeTab === 'favorites' ? activeCategoryConfig[0]?.key ?? 'all' : 'all'
    const shouldPausePollingForRecommendGrid =
        activeTab === 'favorites' &&
        activeCategory === defaultFavoriteCategoryKey &&
        favoriteState.favoritesLoaded &&
        favoriteState.favoriteSymbols.length === 0 &&
        activeCache.list.length === 0

    useMarketPolling({
        scene: 'home',
        tab: activeTab,
        category: activeCategory,
        sort: activeSort,
        enabled: isFocused && !shouldPausePollingForRecommendGrid,
        refreshInterval: 5000,
    })

    // useEffect(() => {
    //     console.log('[ activeCache.list.length ] >', activeCache.list, activeTab)
    // }, [activeCache.list.length, activeTab])

    const shouldShowFooterButton =
        homeRoutes.length > 0 &&
        ((activeTab === 'favorites' && activeCache.list.length > 0) || activeTab !== 'favorites')

    const handlePressFooter = () => {
        if (activeTab === 'favorites') {
            onPressViewMoreFavorites?.()
            return
        }

        onPressViewMoreRanking?.(activeTab as Exclude<HomeMainTabKey, 'favorites'>, activeCategory)
    }

    const renderScene = ({ route }: { route: { key: string; title: string } }) => {
        const sceneTab = route.key as HomeMainTabKey
        const tabState = getTabState(sceneTab)

        if (sceneTab === 'favorites') {
            return (
                <View style={styles.sceneContainer}>
                    <FavoritesContent
                        scrollEnabled={false}
                        scene="home"
                        list={tabState.cache.list}
                        loading={tabState.cache.loading}
                        error={tabState.cache.error}
                        hasRequested={tabState.hasRequested}
                        limit={7}
                        activeCategory={tabState.category}
                        activeCategoryConfig={tabState.categoryConfig}
                        sortState={tabState.sort}
                        onChangeCategory={(category) => setActiveCategory(sceneTab, category)}
                        onPressSortPrice={() => toggleSortField(sceneTab, 'lastPrice')}
                        onPressSortChange={() => toggleSortField(sceneTab, 'changePct')}
                        contentContainerStyle={styles.favoritesContentContainer}
                    />
                </View>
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
                    scrollEnabled={false}
                    items={tabState.cache.list}
                    loading={tabState.cache.loading}
                    error={tabState.cache.error}
                    hasRequested={tabState.hasRequested}
                    limit={7}
                    activeCategoryKey={tabState.category}
                    sortState={tabState.sort}
                    onPressSortPrice={() => toggleSortField(sceneTab, 'lastPrice')}
                    onPressSortChange={() => toggleSortField(sceneTab, 'changePct')}
                />
            </View>
        )
    }

    return (
        <View className="flex-1">
            {homeRoutes.length > 0 ? (
                <MainStaticTabs
                    index={activeIndex}
                    routes={homeRoutes}
                    onIndexChange={(index) => setActiveTab(homeRoutes[index].key)}
                    renderScene={renderScene}
                    tabBarTheme={{
                        showIndicator: false,
                    }}
                    minHeight={verticalScale(430)}
                />
            ) : null}

            {shouldShowFooterButton ? (
                <AppButton
                    className="rounded-full"
                    style={styles.footerButton}
                    textStyle={styles.footerButtonText}
                    onPress={handlePressFooter}
                    type="gray"
                >
                    {t('commonall_text_btn_view_more')}
                </AppButton>
            ) : null}
        </View>
    )
}
