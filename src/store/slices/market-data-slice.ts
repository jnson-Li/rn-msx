import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { getLocalCategoryConfigByKey } from '@/constants/market'
import type {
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

export const makeMarketCacheKey = (tab: string, category: string, sort: SortState, tags = '') => {
    const sortField = sort.field ?? 'none'
    const sortOrder = sort.order ?? 'none'
    const tagsKey = tags || 'none'
    return `${tab}:${category}:${tagsKey}:${sortField}:${sortOrder}`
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
        clearAllMarketData: () => initialState,

        clearMarketTabData: (
            state,
            action: PayloadAction<{
                scene: MarketScene
                tab: string
            }>,
        ) => {
            const { scene, tab } = action.payload
            const scopePrefix = `${tab}:`

            Object.keys(state[scene].cacheByKey).forEach((key) => {
                if (key.startsWith(scopePrefix)) {
                    delete state[scene].cacheByKey[key]
                }
            })
        },

        fetchMarketListStart: (
            state,
            action: PayloadAction<{
                scene: MarketScene
                tab: string
                category: string
                tags?: string
                sort: SortState
            }>,
        ) => {
            const { scene, tab, category, tags, sort } = action.payload
            const key = makeMarketCacheKey(tab, category, sort, tags)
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
                tags?: string
                sort: SortState
                list: MarketRowItem[]
                total: number
                preserveListOnEmpty?: boolean
            }>,
        ) => {
            const { scene, tab, category, tags, sort, list, total, preserveListOnEmpty } =
                action.payload
            const key = makeMarketCacheKey(tab, category, sort, tags)
            const prev = state[scene].cacheByKey[key] ?? createEmptyCache()
            const shouldKeepPreviousList =
                preserveListOnEmpty === true && prev.list.length > 0 && list.length === 0

            state[scene].cacheByKey[key] = {
                list: shouldKeepPreviousList ? prev.list : list,
                total: shouldKeepPreviousList ? prev.total : total,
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
                tags?: string
                sort: SortState
                error: string
            }>,
        ) => {
            const { scene, tab, category, tags, sort, error } = action.payload
            const key = makeMarketCacheKey(tab, category, sort, tags)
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

        updateMarketFavoriteStatus: (
            state,
            action: PayloadAction<{
                symbol: string
                product?: number
                isFavorite: boolean
            }>,
        ) => {
            const { symbol, product, isFavorite } = action.payload

            Object.values(state).forEach((sceneData) => {
                Object.values(sceneData.cacheByKey).forEach((cache) => {
                    cache.list = cache.list.map((item) =>
                        item.symbol === symbol &&
                        (typeof product === 'undefined' ||
                            Number(item.product ?? item.favoriteType ?? item.type) === product)
                            ? {
                                  ...item,
                                  is_favorite: isFavorite ? 1 : 0,
                                  isFavorite: isFavorite ? 1 : 0,
                              }
                            : item,
                    )
                })
            })
        },
    },
})

export const {
    clearAllMarketData,
    clearMarketTabData,
    fetchMarketListStart,
    fetchMarketListSuccess,
    fetchMarketListFailure,
    clearSceneMarketData,
    updateMarketFavoriteStatus,
} = marketDataSlice.actions

export default marketDataSlice.reducer
