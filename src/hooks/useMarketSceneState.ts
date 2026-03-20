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
import type { MarketScene } from '@/types/market'

export default function useMarketSceneState(scene: MarketScene) {
    const dispatch = useDispatch<AppDispatch>()
    const sceneState = useSelector((state: RootState) => state.market.uiByScene[scene])
    const categoryConfigByKey = useSelector((state: RootState) => state.market.categoryConfigByKey)
    const cacheByKey = useSelector((state: RootState) => state.market.cacheByKey)

    const activeTab = sceneState.activeMainTab
    const activeCategory = sceneState.activeCategoryByTab[activeTab]
    const activeSort = sceneState.sortByTab[activeTab]

    const activeCategoryConfig = useMemo(() => {
        const key = makeCategoryConfigKey(scene, activeTab)
        return categoryConfigByKey[key] ?? []
    }, [scene, activeTab, categoryConfigByKey])

    const activeCache = useMemo(() => {
        const key = makeMarketCacheKey(scene, activeTab, activeCategory, activeSort)
        return (
            cacheByKey[key] ?? {
                list: [],
                total: 0,
                loading: false,
                error: null,
                lastUpdated: null,
            }
        )
    }, [scene, activeTab, activeCategory, activeSort, cacheByKey])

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
