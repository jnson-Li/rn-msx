import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type {
    MarketCategoryItem,
    MarketCacheEntry,
    MarketRowItem,
    MarketScene,
    MarketState,
    SortState,
} from '@/types/market'

const createEmptyCache = (): MarketCacheEntry => ({
    list: [],
    total: 0,
    loading: false,
    error: null,
    lastUpdated: null,
})

const initialState: MarketState = {
    uiByScene: {
        home: {
            activeMainTab: 'favorites',
            activeCategoryByTab: {
                favorites: 'rwa',
                hot: 'rwa',
                gainers: 'rwa',
                losers: 'rwa',
                new: 'rwa',
            },
            sortByTab: {
                favorites: { field: null, order: null },
                hot: { field: null, order: null },
                gainers: { field: null, order: null },
                losers: { field: null, order: null },
                new: { field: null, order: null },
            },
        },
        market: {
            activeMainTab: 'favorites',
            activeCategoryByTab: {
                favorites: 'all',
                spot: 'crypto',
                futures: 'crypto_futures',
            },
            sortByTab: {
                favorites: { field: null, order: null },
                spot: { field: null, order: null },
                futures: { field: null, order: null },
            },
        },
        ranking: {
            activeMainTab: 'hot',
            activeCategoryByTab: {
                hot: 'rwa',
                gainers: 'rwa',
                losers: 'rwa',
                new: 'rwa',
            },
            sortByTab: {
                hot: { field: null, order: null },
                gainers: { field: null, order: null },
                losers: { field: null, order: null },
                new: { field: null, order: null },
            },
        },
    },
    categoryConfigByKey: {},
    cacheByKey: {},
}

export const makeCategoryConfigKey = (scene: MarketScene, tab: string) => `${scene}:${tab}`
export const makeMarketCacheKey = (
    scene: MarketScene,
    tab: string,
    category: string,
    sort: SortState,
) => {
    const sortField = sort.field ?? 'none'
    const sortOrder = sort.order ?? 'none'
    return `${scene}:${tab}:${category}:${sortField}:${sortOrder}`
}

const marketSlice = createSlice({
    name: 'market',
    initialState,
    reducers: {
        setSceneActiveMainTab: (
            state,
            action: PayloadAction<{ scene: MarketScene; tab: string }>,
        ) => {
            const { scene, tab } = action.payload
            state.uiByScene[scene].activeMainTab = tab
        },

        setSceneActiveCategory: (
            state,
            action: PayloadAction<{ scene: MarketScene; tab: string; category: string }>,
        ) => {
            const { scene, tab, category } = action.payload
            state.uiByScene[scene].activeCategoryByTab[tab] = category
        },

        setSceneSort: (
            state,
            action: PayloadAction<{ scene: MarketScene; tab: string; sort: SortState }>,
        ) => {
            const { scene, tab, sort } = action.payload
            state.uiByScene[scene].sortByTab[tab] = sort
        },

        toggleSceneSortField: (
            state,
            action: PayloadAction<{
                scene: MarketScene
                tab: string
                field: 'lastPrice' | 'changePct'
            }>,
        ) => {
            const { scene, tab, field } = action.payload
            const current = state.uiByScene[scene].sortByTab[tab] ?? {
                field: null,
                order: null,
            }

            if (current.field !== field) {
                state.uiByScene[scene].sortByTab[tab] = {
                    field,
                    order: 'desc',
                }
                return
            }

            if (current.order === 'desc') {
                state.uiByScene[scene].sortByTab[tab] = {
                    field,
                    order: 'asc',
                }
                return
            }

            if (current.order === 'asc') {
                state.uiByScene[scene].sortByTab[tab] = {
                    field: null,
                    order: null,
                }
                return
            }

            state.uiByScene[scene].sortByTab[tab] = {
                field,
                order: 'desc',
            }
        },

        setCategoryConfig: (
            state,
            action: PayloadAction<{
                scene: MarketScene
                tab: string
                categories: MarketCategoryItem[]
            }>,
        ) => {
            const { scene, tab, categories } = action.payload
            const key = makeCategoryConfigKey(scene, tab)
            state.categoryConfigByKey[key] = categories

            const currentCategory = state.uiByScene[scene].activeCategoryByTab[tab]
            const valid = categories.some((item) => item.key === currentCategory)

            if (!valid && categories.length > 0) {
                state.uiByScene[scene].activeCategoryByTab[tab] = categories[0].key
            }
        },

        fetchMarketListStart: (
            state,
            action: PayloadAction<{
                scene: MarketScene
                tab: string
                category: string
                sort: SortState
            }>,
        ) => {
            const { scene, tab, category, sort } = action.payload
            const key = makeMarketCacheKey(scene, tab, category, sort)
            const prev = state.cacheByKey[key] ?? createEmptyCache()

            state.cacheByKey[key] = {
                ...prev,
                loading: true,
                error: null,
            }
        },

        fetchMarketListSuccess: (
            state,
            action: PayloadAction<{
                scene: MarketScene
                tab: string
                category: string
                sort: SortState
                list: MarketRowItem[]
                total: number
            }>,
        ) => {
            const { scene, tab, category, sort, list, total } = action.payload
            const key = makeMarketCacheKey(scene, tab, category, sort)

            state.cacheByKey[key] = {
                list,
                total,
                loading: false,
                error: null,
                lastUpdated: Date.now(),
            }
        },

        fetchMarketListFailure: (
            state,
            action: PayloadAction<{
                scene: MarketScene
                tab: string
                category: string
                sort: SortState
                error: string
            }>,
        ) => {
            const { scene, tab, category, sort, error } = action.payload
            const key = makeMarketCacheKey(scene, tab, category, sort)
            const prev = state.cacheByKey[key] ?? createEmptyCache()

            state.cacheByKey[key] = {
                ...prev,
                loading: false,
                error,
            }
        },
    },
})

export const {
    setSceneActiveMainTab,
    setSceneActiveCategory,
    setSceneSort,
    toggleSceneSortField,
    setCategoryConfig,
    fetchMarketListStart,
    fetchMarketListSuccess,
    fetchMarketListFailure,
} = marketSlice.actions

export default marketSlice.reducer
