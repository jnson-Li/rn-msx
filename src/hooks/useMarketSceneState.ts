import { useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { RootState, AppDispatch } from '@/store'
import {
    setSceneActiveCategory,
    setSceneActiveMainTab,
    toggleSceneSortField,
    makeCategoryConfigKey,
    makeMarketCacheKey,
} from '@/store/slices/market-slice'
import type { MarketCacheEntry, MarketScene } from '@/types/market'

const emptyCache: MarketCacheEntry = {
    list: [],
    total: 0,
    loading: false,
    error: null,
    lastUpdated: null,
}

export default function useMarketSceneState(scene: MarketScene) {
    const dispatch = useDispatch<AppDispatch>()
    const sceneState = useSelector((state: RootState) => state.market.uiByScene[scene])

    const activeTab = sceneState.activeMainTab
    const activeCategory = sceneState.activeCategoryByTab[activeTab]
    const activeSort = sceneState.sortByTab[activeTab]
    const activeCategoryConfigKey = useMemo(
        () => makeCategoryConfigKey(scene, activeTab),
        [scene, activeTab],
    )
    const activeCacheKey = useMemo(
        () => makeMarketCacheKey(scene, activeTab, activeCategory, activeSort),
        [scene, activeTab, activeCategory, activeSort],
    )

    const activeCategoryConfig = useSelector(
        (state: RootState) => state.market.categoryConfigByKey[activeCategoryConfigKey] ?? [],
    )
    const activeCache = useSelector(
        (state: RootState) => state.market.cacheByKey[activeCacheKey] ?? emptyCache,
    )

    return {
        activeTab,
        activeCategory,
        activeSort,
        activeCategoryConfig,
        activeCache,

        setActiveTab: (tab: string) => dispatch(setSceneActiveMainTab({ scene, tab })),
        setActiveCategory: (tab: string, category: string) =>
            dispatch(setSceneActiveCategory({ scene, tab, category })),
        toggleSortField: (tab: string, field: 'lastPrice' | 'changePct') =>
            dispatch(toggleSceneSortField({ scene, tab, field })),
    }
}
