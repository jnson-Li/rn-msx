import type { FavoriteBatchItem } from '@/types/favorite'
import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export interface FavoriteRecommendItem extends FavoriteBatchItem {
    icon: string
    icons?: any
    product: number
    symbol: string
    name: string
    quoteSymbol?: string
    selected: boolean
}

export interface FavoriteState {
    favoriteSymbols: string[]
    favoriteSilentRefreshVersion: number
    favoriteOrderSyncVersion: number
    favoriteOrderSyncSourceScene: 'home' | 'market' | null
    recommendList: FavoriteRecommendItem[]
    favoritesVersion: number
}

const initialState: FavoriteState = {
    favoriteSymbols: [],
    favoriteSilentRefreshVersion: 0,
    favoriteOrderSyncVersion: 0,
    favoriteOrderSyncSourceScene: null,
    recommendList: [],
    favoritesVersion: 0,
}

const favoriteSlice = createSlice({
    name: 'favorite',
    initialState,
    reducers: {
        setRecommendList: (state, action: PayloadAction<FavoriteRecommendItem[]>) => {
            state.recommendList = action.payload
        },

        toggleRecommendSymbol: (state, action: PayloadAction<string>) => {
            const item = state.recommendList.find((it) => it.symbol === action.payload)
            if (item) {
                item.selected = !item.selected
            }
        },

        setRecommendSelectedSymbols: (state, action: PayloadAction<string[]>) => {
            const selectedSet = new Set(action.payload)
            state.recommendList = state.recommendList.map((item) => ({
                ...item,
                selected: selectedSet.has(item.symbol),
            }))
        },

        addFavoriteSymbols: (state, action: PayloadAction<string[]>) => {
            const merged = Array.from(new Set([...state.favoriteSymbols, ...action.payload]))
            state.favoriteSymbols = merged
        },

        removeFavoriteSymbol: (state, action: PayloadAction<string>) => {
            state.favoriteSymbols = state.favoriteSymbols.filter(
                (symbol) => symbol !== action.payload,
            )
        },

        replaceFavoriteSymbols: (state, action: PayloadAction<string[]>) => {
            state.favoriteSymbols = Array.from(new Set(action.payload))
        },

        bumpFavoritesVersion: (state) => {
            state.favoritesVersion += 1
        },

        bumpFavoriteSilentRefreshVersion: (state) => {
            state.favoriteSilentRefreshVersion = (state.favoriteSilentRefreshVersion ?? 0) + 1
        },

        emitFavoriteOrderSync: (state, action: PayloadAction<'home' | 'market'>) => {
            state.favoriteOrderSyncVersion += 1
            state.favoriteOrderSyncSourceScene = action.payload
        },
    },
})

export const {
    setRecommendList,
    toggleRecommendSymbol,
    setRecommendSelectedSymbols,
    addFavoriteSymbols,
    removeFavoriteSymbol,
    replaceFavoriteSymbols,
    bumpFavoritesVersion,
    bumpFavoriteSilentRefreshVersion,
    emitFavoriteOrderSync,
} = favoriteSlice.actions

export default favoriteSlice.reducer
