import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { MarketScene, MarketState, SortState } from '@/types/market'

const initialState: MarketState = {
    uiByScene: {
        home: {
            activeMainTab: 'hot', //'favorites', 默认热门
            activeCategoryByTab: {
                favorites: 'all',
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
                spot: 'rwa',
                futures: 'rwa_futures',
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
}

const marketSlice = createSlice({
    name: 'market',
    initialState,
    reducers: {
        resetMarketUiState: () => initialState,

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
    },
})

export const {
    resetMarketUiState,
    setSceneActiveMainTab,
    setSceneActiveCategory,
    setSceneSort,
    toggleSceneSortField,
} = marketSlice.actions

export default marketSlice.reducer
