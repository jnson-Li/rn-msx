import { useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { RootState, AppDispatch } from '@/store'
import {
    setSceneActiveCategory,
    setSceneActiveMainTab,
    toggleSceneSortField,
} from '@/store/slices/market-slice'
import { makeCategoryConfigKey, makeMarketCacheKey } from '@/store/slices/market-data-slice'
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
    const sceneData = useSelector((state: RootState) => state.marketData[scene])

    const activeTab = sceneState.activeMainTab
    const activeCategory = sceneState.activeCategoryByTab[activeTab]
    const activeSort = sceneState.sortByTab[activeTab]
    const activeCategoryConfigKey = useMemo(
        () => makeCategoryConfigKey(activeTab),
        [activeTab],
    )
    const activeCacheKey = useMemo(
        () => makeMarketCacheKey(activeTab, activeCategory, activeSort),
        [activeTab, activeCategory, activeSort],
    )

    const activeCategoryConfig = sceneData?.categoryConfigByKey[activeCategoryConfigKey] ?? []
    const activeCache = sceneData?.cacheByKey[activeCacheKey] ?? emptyCache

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
