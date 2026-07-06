import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useIsFocused } from '@react-navigation/native'
import { useSelector } from 'react-redux'
import MarketSwipeFollowTabs from './MarketSwipeFollowTabs'
import MarketCategoryTabs from './MarketCategoryTabs'
import MarketListWithLiveQuotes from './MarketListWithLiveQuotes'
import FavoritesContent from './FavoritesContent'
import useMarketSceneState from '@/hooks/useMarketSceneState'
import useMarketPolling from '@/hooks/useMarketPolling'
import type { HomeMainTabKey } from '@/types/market'
import { useTranslation } from 'react-i18next'
import AppButton from '../AppButton'
import {
    proportionalFontScale,
    proportionalVerticalScale,
    proportionalScale,
} from '@/utils/size-matters'

interface Props {
    refreshKey?: number
    onPressViewMoreFavorites?: () => void
    onPressViewMoreRanking?: (tab: Exclude<HomeMainTabKey, 'favorites'>, category: string) => void
    onPressOpenSearch?: () => void
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    sceneContainer: {
        height: '100%',
    },
    favoritesContentContainer: {
        paddingBottom: proportionalVerticalScale(24),
    },
    footerButton: {
        height: proportionalVerticalScale(44),
        marginTop: proportionalVerticalScale(8),
        marginHorizontal: proportionalScale(16),
    },
    footerButtonText: {
        fontSize: proportionalFontScale(15),
        lineHeight: proportionalFontScale(22),
    },
})

export default function HomeMarketSection({
    refreshKey = 0,
    onPressViewMoreFavorites,
    onPressViewMoreRanking,
    onPressOpenSearch,
}: Props) {
    const isInteractingWithCategoryTabsRef = useRef(false)
    const isPagerSwipingRef = useRef(false)
    const resumeFavoritePollingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const [favoriteDragPollingPaused, setFavoriteDragPollingPaused] = useState(false)
    const [favoritePollingResumeVersion, setFavoritePollingResumeVersion] = useState(0)
    const [manualRefreshKey, setManualRefreshKey] = useState(0)
    const {
        activeTab,
        activeCategory,
        activeCategoryConfig,
        activeSort,
        activeCache,
        activeHasRequested,
        visibleMainTabs,
        getTabState,
        setActiveTab,
        setActiveCategory,
        toggleSortField,
    } = useMarketSceneState('home')
    const { t } = useTranslation()
    const isFocused = useIsFocused()
    const favoritesVersion = useSelector((state: any) => state.favorite.favoritesVersion)
    const favoriteSilentRefreshVersion = useSelector(
        (state: any) => state.favorite.favoriteSilentRefreshVersion ?? 0,
    )
    const favoriteRecommendListLength = useSelector(
        (state: any) => state.favorite.recommendList.length,
    )

    const homeRoutes = useMemo<{ key: string; title: string }[]>(
        () =>
            [
                { key: 'favorites', title: t('swaptrade_market_item_favorites') },
                { key: 'hot', title: t('swaptrade_market_segmentedctl_trending') },
                { key: 'new', title: t('stonks_new_coin_ranking') },
                { key: 'gainers', title: t('stonks_top_gainers') },
                { key: 'losers', title: t('stonks_top_losers') },
            ].filter((item) => visibleMainTabs.includes(item.key)),
        [t, visibleMainTabs],
    )

    const activeIndex = useMemo(() => {
        const idx = homeRoutes.findIndex((item) => item.key === activeTab)
        return idx < 0 ? 0 : idx
    }, [activeTab, homeRoutes])

    const defaultFavoriteCategoryKey =
        activeTab === 'favorites' ? (activeCategoryConfig[0]?.key ?? 'all') : 'all'
    const shouldPausePollingForRecommendGrid =
        activeTab === 'favorites' &&
        activeCategory === defaultFavoriteCategoryKey &&
        activeHasRequested &&
        !activeCache.loading &&
        !activeCache.error &&
        activeCache.list.length === 0
    const shouldUseFavoritesRecommendMinHeight =
        activeTab === 'favorites' &&
        activeCategory === defaultFavoriteCategoryKey &&
        activeHasRequested &&
        !activeCache.loading &&
        !activeCache.error &&
        activeCache.list.length === 0 &&
        favoriteRecommendListLength > 0

    const handleFavoriteDragSortingChange = useCallback((sorting: boolean) => {
        if (resumeFavoritePollingTimerRef.current) {
            clearTimeout(resumeFavoritePollingTimerRef.current)
            resumeFavoritePollingTimerRef.current = null
        }

        if (sorting) {
            setFavoriteDragPollingPaused(true)
            return
        }

        resumeFavoritePollingTimerRef.current = setTimeout(() => {
            setFavoritePollingResumeVersion((prev) => prev + 1)
            setFavoriteDragPollingPaused(false)
            resumeFavoritePollingTimerRef.current = null
        }, 5000)
    }, [])

    useEffect(
        () => () => {
            if (resumeFavoritePollingTimerRef.current) {
                clearTimeout(resumeFavoritePollingTimerRef.current)
                resumeFavoritePollingTimerRef.current = null
            }
        },
        [],
    )

    useMarketPolling({
        scene: 'home',
        tab: activeTab,
        category: activeCategory,
        sort: activeSort,
        enabled: isFocused && !shouldPausePollingForRecommendGrid && !favoriteDragPollingPaused,
        refreshInterval: 5000,
        silentRefreshKey: activeTab === 'favorites' ? favoriteSilentRefreshVersion : undefined,
        refreshKey:
            refreshKey + manualRefreshKey + (activeTab === 'favorites' ? favoritesVersion : 0),
        initialFetchSilent: activeTab === 'favorites' && favoritePollingResumeVersion > 0,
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

    const handleCategoryTabsInteractionChange = useCallback((interacting: boolean) => {
        isInteractingWithCategoryTabsRef.current = interacting
    }, [])

    const shouldDisableMarketItemPress = useCallback(() => isPagerSwipingRef.current, [])

    const handlePagerSwipeStateChange = useCallback((swiping: boolean) => {
        isPagerSwipingRef.current = swiping
    }, [])

    const handleRetry = useCallback(() => {
        setManualRefreshKey((prev) => prev + 1)
    }, [])

    const renderScene = ({ route }: { route: { key: string; title: string } }) => {
        const sceneTab = route.key as HomeMainTabKey
        const tabState = getTabState(sceneTab)

        if (sceneTab === 'favorites') {
            return (
                <View style={styles.sceneContainer}>
                    <FavoritesContent
                        scrollEnabled={false}
                        isActive={activeTab === 'favorites'}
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
                        onPressMore={onPressOpenSearch}
                        onRetry={handleRetry}
                        onCategoryTabsInteractionChange={handleCategoryTabsInteractionChange}
                        onDragSortingChange={handleFavoriteDragSortingChange}
                        shouldDisableItemPress={shouldDisableMarketItemPress}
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
                    onInteractionChange={handleCategoryTabsInteractionChange}
                />

                <MarketListWithLiveQuotes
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
                    onPressMore={onPressOpenSearch}
                    onRetry={handleRetry}
                    shouldDisableItemPress={shouldDisableMarketItemPress}
                />
            </View>
        )
    }

    return (
        <View style={styles.container}>
            {homeRoutes.length > 0 ? (
                <MarketSwipeFollowTabs
                    index={activeIndex}
                    routes={homeRoutes}
                    onIndexChange={(index) => setActiveTab(homeRoutes[index].key)}
                    renderScene={renderScene}
                    tabBarTheme={{
                        showIndicator: false,
                        contentContainerStyle: {
                            paddingHorizontal: proportionalScale(16),
                        },
                    }}
                    minHeight={
                        shouldUseFavoritesRecommendMinHeight
                            ? proportionalVerticalScale(436)
                            : proportionalVerticalScale(490)
                    }
                    shouldBlockSwipe={() => isInteractingWithCategoryTabsRef.current}
                    onSwipeStateChange={handlePagerSwipeStateChange}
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
