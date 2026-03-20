import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export interface FavoriteRecommendItem {
    symbol: string
    name: string
    quoteSymbol?: string
    selected: boolean
}

export interface FavoriteState {
    favoriteSymbols: string[]
    recommendList: FavoriteRecommendItem[]
    recommendLoaded: boolean
}

const defaultRecommendSymbols: FavoriteRecommendItem[] = [
    { symbol: 'AAPL.M', name: 'Apple Inc', quoteSymbol: '/USDT', selected: true },
    { symbol: 'MSFT.M', name: 'Microsoft Corp', quoteSymbol: '/USDT', selected: true },
    { symbol: 'GOOGL.M', name: 'Alphabet Inc', quoteSymbol: '/USDT', selected: true },
    { symbol: 'AMZN.M', name: 'Amazon.com Inc', quoteSymbol: '/USDT', selected: true },
    { symbol: 'META.M', name: 'Meta Platforms', quoteSymbol: '/USDT', selected: true },
    { symbol: 'NVDA.M', name: 'Nvidia Corporation', quoteSymbol: '/USDT', selected: true },
    { symbol: 'TSLA.M', name: 'Tesla Inc', quoteSymbol: '/USDT', selected: true },
    { symbol: 'NFLX.M', name: 'Netflix Inc', quoteSymbol: '/USDT', selected: true },
]

const initialState: FavoriteState = {
    favoriteSymbols: [],
    recommendList: defaultRecommendSymbols,
    recommendLoaded: false,
}

const favoriteSlice = createSlice({
    name: 'favorite',
    initialState,
    reducers: {
        setRecommendList: (state, action: PayloadAction<FavoriteRecommendItem[]>) => {
            state.recommendList = action.payload
            state.recommendLoaded = true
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
    },
})

export const {
    setRecommendList,
    toggleRecommendSymbol,
    setRecommendSelectedSymbols,
    addFavoriteSymbols,
    removeFavoriteSymbol,
    replaceFavoriteSymbols,
} = favoriteSlice.actions

export default favoriteSlice.reducer
