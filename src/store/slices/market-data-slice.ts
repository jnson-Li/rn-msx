import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { getLocalCategoryConfigByKey } from '@/constants/market'
import type {
    MarketCategoryItem,
    MarketCacheEntry,
    MarketDataState,
    MarketRowItem,
    MarketScene,
    MarketSceneDataState,
    SortState,
} from '@/types/market'

const MAX_CACHE_ENTRIES_PER_SCOPE = 6

const createEmptyCache = (): MarketCacheEntry => ({
    list: [],
    total: 0,
    loading: false,
    error: null,
    lastUpdated: null,
})

const createEmptySceneData = (scene: MarketScene): MarketSceneDataState => ({
    categoryConfigByKey: getLocalCategoryConfigByKey(scene),
    cacheByKey: {},
})

const initialState: MarketDataState = {
    home: createEmptySceneData('home'),
    market: createEmptySceneData('market'),
    ranking: createEmptySceneData('ranking'),
}

export const makeCategoryConfigKey = (tab: string) => tab

export const makeMarketCacheKey = (tab: string, category: string, sort: SortState) => {
    const sortField = sort.field ?? 'none'
    const sortOrder = sort.order ?? 'none'
    return `${tab}:${category}:${sortField}:${sortOrder}`
}

const pruneMarketCache = (
    state: MarketDataState,
    scene: MarketScene,
    tab: string,
    activeKey: string,
) => {
    const sceneData = state[scene]
    const scopePrefix = `${tab}:`
    const scopedKeys = Object.keys(sceneData.cacheByKey).filter((key) =>
        key.startsWith(scopePrefix),
    )

    if (scopedKeys.length <= MAX_CACHE_ENTRIES_PER_SCOPE) {
        return
    }

    const overflow = scopedKeys.length - MAX_CACHE_ENTRIES_PER_SCOPE
    const removableKeys = scopedKeys
        .filter((key) => key !== activeKey)
        .sort((a, b) => {
            const aUpdatedAt = sceneData.cacheByKey[a]?.lastUpdated ?? 0
            const bUpdatedAt = sceneData.cacheByKey[b]?.lastUpdated ?? 0
            return aUpdatedAt - bUpdatedAt
        })
        .slice(0, overflow)

    removableKeys.forEach((key) => {
        delete sceneData.cacheByKey[key]
    })
}

const marketDataSlice = createSlice({
    name: 'marketData',
    initialState,
    reducers: {
        setCategoryConfig: (
            state,
            action: PayloadAction<{
                scene: MarketScene
                tab: string
                categories: MarketCategoryItem[]
            }>,
        ) => {
            const { scene, tab, categories } = action.payload
            const key = makeCategoryConfigKey(tab)
            state[scene].categoryConfigByKey[key] = categories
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
            const key = makeMarketCacheKey(tab, category, sort)
            const prev = state[scene].cacheByKey[key] ?? createEmptyCache()

            state[scene].cacheByKey[key] = {
                ...prev,
                loading: true,
                error: null,
            }
            pruneMarketCache(state, scene, tab, key)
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
            const key = makeMarketCacheKey(tab, category, sort)

            state[scene].cacheByKey[key] = {
                list,
                total,
                loading: false,
                error: null,
                lastUpdated: Date.now(),
            }
            pruneMarketCache(state, scene, tab, key)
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
            const key = makeMarketCacheKey(tab, category, sort)
            const prev = state[scene].cacheByKey[key] ?? createEmptyCache()

            state[scene].cacheByKey[key] = {
                ...prev,
                loading: false,
                error,
            }
            pruneMarketCache(state, scene, tab, key)
        },

        clearSceneMarketData: (state, action: PayloadAction<{ scene: MarketScene }>) => {
            state[action.payload.scene] = createEmptySceneData(action.payload.scene)
        },
    },
})

export const {
    setCategoryConfig,
    fetchMarketListStart,
    fetchMarketListSuccess,
    fetchMarketListFailure,
    clearSceneMarketData,
} = marketDataSlice.actions

export default marketDataSlice.reducer
