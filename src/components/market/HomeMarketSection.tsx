import React, { useEffect, useMemo } from 'react'
import { View } from 'react-native'
import MainSwipeTabs from './MainSwipeTabs'
import MarketCategoryTabs from './MarketCategoryTabs'
import MarketList from './MarketList'
import FavoritesContent from './FavoritesContent'
import useMarketSceneState from '@/hooks/useMarketSceneState'
import useMarketPolling from '@/hooks/useMarketPolling'
import type { HomeMainTabKey } from '@/types/market'
import { useTranslation } from 'react-i18next'
import AppButton from '../AppButton'

interface Props {
    onPressViewMoreFavorites?: () => void
    onPressViewMoreRanking?: (tab: Exclude<HomeMainTabKey, 'favorites'>) => void
}

export default function HomeMarketSection({
    onPressViewMoreFavorites,
    onPressViewMoreRanking,
}: Props) {
    const {
        activeTab,
        activeCategory,
        activeSort,
        activeCategoryConfig,
        activeCache,
        setActiveTab,
        setActiveCategory,
        toggleSortField,
    } = useMarketSceneState('home')
    const { t } = useTranslation()

    const homeRoutes: { key: HomeMainTabKey; title: string }[] = [
        { key: 'favorites', title: t('swaptrade_market_item_favorites') },
        { key: 'hot', title: t('swaptrade_market_segmentedctl_trending') },
        { key: 'gainers', title: t('stonks_top_gainers') },
        { key: 'losers', title: t('stonks_top_losers') },
        { key: 'new', title: t('chart_tooltip_triggerprice_lastprice') },
    ]

    const activeIndex = useMemo(() => {
        const idx = homeRoutes.findIndex((item) => item.key === activeTab)
        return idx < 0 ? 0 : idx
    }, [activeTab, t])

    useMarketPolling({
        scene: 'home',
        tab: activeTab,
        category: activeCategory,
        sort: activeSort,
        enabled: true,
        refreshInterval: 5000,
    })

    useEffect(() => {
        console.log('[ activeCache.list.length ] >', activeCache.list.length, activeTab)
    }, [activeCache.list.length, activeTab])

    const shouldShowFooterButton =
        (activeTab === 'favorites' && activeCache.list.length > 0) || activeTab !== 'favorites'

    const handlePressFooter = () => {
        if (activeTab === 'favorites') {
            onPressViewMoreFavorites?.()
            return
        }

        onPressViewMoreRanking?.(activeTab as Exclude<HomeMainTabKey, 'favorites'>)
    }

    const renderScene = ({ route }: { route: { key: string; title: string } }) => {
        const sceneTab = route.key as HomeMainTabKey

        if (sceneTab === 'favorites') {
            return (
                <View className="">
                    <FavoritesContent
                        scrollEnabled={false}
                        scene="home"
                        list={activeCache.list}
                        loading={activeCache.loading}
                        error={activeCache.error}
                        limit={7}
                        activeCategory={activeCategory}
                        activeCategoryConfig={activeCategoryConfig}
                        sortState={activeSort}
                        onChangeCategory={(category) => setActiveCategory(sceneTab, category)}
                        onPressSortPrice={() => toggleSortField(sceneTab, 'lastPrice')}
                        onPressSortChange={() => toggleSortField(sceneTab, 'changePct')}
                        contentContainerStyle={{ paddingBottom: 24 }}
                    />
                </View>
            )
        }

        return (
            <View className="h-[480px]">
                <MarketCategoryTabs
                    value={activeCategory}
                    options={activeCategoryConfig}
                    onChange={(category) => setActiveCategory(sceneTab, category)}
                />

                <MarketList
                    scrollEnabled={false}
                    items={activeCache.list}
                    loading={activeCache.loading}
                    error={activeCache.error}
                    limit={7}
                    sortState={activeSort}
                    onPressSortPrice={() => toggleSortField(sceneTab, 'lastPrice')}
                    onPressSortChange={() => toggleSortField(sceneTab, 'changePct')}
                />
            </View>
        )
    }

    return (
        <View className="flex-1">
            <MainSwipeTabs
                index={activeIndex}
                routes={homeRoutes}
                onIndexChange={(index) => setActiveTab(homeRoutes[index].key)}
                renderScene={renderScene}
                tabBarTheme={{
                    showIndicator: false,
                }}
                minHeight={400}
            />

            {shouldShowFooterButton ? (
                <AppButton
                    className="mt-4 rounded-full"
                    textClassName="text-[14px]"
                    onPress={handlePressFooter}
                    type="gray"
                >
                    {t('commonall_text_btn_view_more')}
                </AppButton>
            ) : null}
        </View>
    )
}
