import { useEffect, useMemo } from 'react'
// [REGION-RWA-FILTER] 回退：import 仅保留 getLocalCategoryConfigByKey、getSceneMainTabKeys
import {
    filterCategoryConfigByRegion,
    getLocalCategoryConfigByKey,
    getSceneMainTabKeys,
} from '@/constants/market'
import { useDispatch, useSelector } from 'react-redux'
import type { RootState, AppDispatch } from '@/store'
import { useTranslation } from 'react-i18next'
import {
    setSceneActiveCategory,
    setSceneActiveMainTab,
    toggleSceneSortField,
} from '@/store/slices/market-slice'
import { makeCategoryConfigKey, makeMarketCacheKey } from '@/store/slices/market-data-slice'
import type { LocalizedMarketCategoryItem, MarketCacheEntry, MarketScene } from '@/types/market'

const emptyCache: MarketCacheEntry = {
    list: [],
    total: 0,
    loading: false,
    error: null,
    lastUpdated: null,
}

export default function useMarketSceneState(scene: MarketScene) {
    const dispatch = useDispatch<AppDispatch>()
    const { t } = useTranslation()
    const sceneState = useSelector((state: RootState) => state.market.uiByScene[scene])
    const sceneData = useSelector((state: RootState) => state.marketData[scene])
    // --- REGION-RWA-FILTER begin（回退：改回一行 rawCategoryConfigByTab = sceneData ?? getLocal...）---
    const regionCountryCode = useSelector((state: RootState) => state.appFlags.regionCountryCode)
    const rawCategoryConfigByTab = useMemo(() => {
        const base = sceneData?.categoryConfigByKey ?? getLocalCategoryConfigByKey(scene)
        return filterCategoryConfigByRegion(base, regionCountryCode)
    }, [sceneData?.categoryConfigByKey, scene, regionCountryCode])
    // --- REGION-RWA-FILTER end ---
    const categoryConfigByTab = useMemo(
        () =>
            Object.fromEntries(
                Object.entries(rawCategoryConfigByTab).map(([tab, categories]) => [
                    tab,
                    categories.map(
                        (item): LocalizedMarketCategoryItem => ({
                            key: item.key,
                            label: t(item.labelKey),
                        }),
                    ),
                ]),
            ) as Record<string, LocalizedMarketCategoryItem[]>,
        [rawCategoryConfigByTab, t],
    )
    const visibleMainTabs = useMemo(
        () =>
            getSceneMainTabKeys(scene).filter((tab) => (categoryConfigByTab[tab] ?? []).length > 0),
        [categoryConfigByTab, scene],
    )
    const activeTab = visibleMainTabs.includes(sceneState.activeMainTab)
        ? sceneState.activeMainTab
        : (visibleMainTabs[0] ?? sceneState.activeMainTab)
    const getTabState = useMemo(
        () =>
            (tab: string, tags = '') => {
                const categoryConfigKey = makeCategoryConfigKey(tab)
                const categoryConfig = categoryConfigByTab[categoryConfigKey] ?? []
                const rawCategory = sceneState.activeCategoryByTab[tab]
                const sort = sceneState.sortByTab[tab] ?? { field: null, order: null }
                const resolvedCategory =
                    categoryConfig.length === 0
                        ? (rawCategory ?? '')
                        : categoryConfig.some((item) => item.key === rawCategory)
                          ? (rawCategory ?? categoryConfig[0].key)
                          : categoryConfig[0].key
                const cacheKey = makeMarketCacheKey(tab, resolvedCategory, sort, tags)
                const hasRequested = Object.prototype.hasOwnProperty.call(
                    sceneData?.cacheByKey ?? {},
                    cacheKey,
                )

                return {
                    category: resolvedCategory,
                    sort,
                    categoryConfig,
                    cacheKey,
                    hasRequested,
                    cache: sceneData?.cacheByKey[cacheKey] ?? emptyCache,
                }
            },
        [
            categoryConfigByTab,
            sceneData?.cacheByKey,
            sceneState.activeCategoryByTab,
            sceneState.sortByTab,
        ],
    )
    const activeTabState = useMemo(() => getTabState(activeTab), [activeTab, getTabState])
    const activeCategory = activeTabState.category
    const activeSort = activeTabState.sort
    const activeCategoryConfig = activeTabState.categoryConfig
    const activeCache = activeTabState.cache
    const activeHasRequested = activeTabState.hasRequested
    const activeCategoryRaw = sceneState.activeCategoryByTab[activeTab]

    useEffect(() => {
        if (sceneState.activeMainTab !== activeTab) {
            dispatch(setSceneActiveMainTab({ scene, tab: activeTab }))
        }
    }, [activeTab, dispatch, scene, sceneState.activeMainTab])

    useEffect(() => {
        if (activeCategoryRaw !== activeCategory) {
            dispatch(
                setSceneActiveCategory({
                    scene,
                    tab: activeTab,
                    category: activeCategory,
                }),
            )
        }
    }, [activeCategory, activeCategoryRaw, activeTab, dispatch, scene])

    return {
        activeTab,
        activeCategory,
        activeSort,
        activeCategoryConfig,
        activeCache,
        activeHasRequested,
        visibleMainTabs,
        getTabState,

        setActiveTab: (tab: string) => dispatch(setSceneActiveMainTab({ scene, tab })),
        setActiveCategory: (tab: string, category: string) =>
            dispatch(setSceneActiveCategory({ scene, tab, category })),
        toggleSortField: (tab: string, field: 'lastPrice' | 'changePct') =>
            dispatch(toggleSceneSortField({ scene, tab, field })),
    }
}
