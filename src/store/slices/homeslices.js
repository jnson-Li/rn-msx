import { createSlice } from '@reduxjs/toolkit'

const homeSlice = createSlice({
    name: 'home',
    initialState: {
        tokenList: [],
        stonkList: [],
        stonkFavoriteList: [],
        stonkFavoriteChange: 0,
        stonkTransactionChanges: 0,
        allUsSharesList: [],
        myAcctPosList: [],
        allUsSharesList: [],
        currentAmount: {
            pnlTotal: '0',
            pnlRate: '0',
        },
        goodsRWA: {},
    },
    reducers: {
        setTokenListStore(state, action) {
            state.tokenList = action.payload
        },
        setStonk100ListStore(state, action) {
            state.stonkList = action.payload
        },
        setStonkFavoriteListStore(state, action) {
            state.stonkFavoriteList = action.payload
        },
        setStonkFavoriteChangeStore(state, action) {
            state.stonkFavoriteChange = action.payload
        },
        setStonkTransactionChangeStore(state, action) {
            state.stonkTransactionChanges = action.payload
        },
        setAllUsSharesList(state, action) {
            state.allUsSharesList = action.payload
        },
        setMyAcctPosList: (state, action) => {
            state.myAcctPosList = action.payload
        },
        setAllUsSharesList: (state, action) => {
            state.allUsSharesList = action.payload
        },
        setCurrentAmount: (state, action) => {
            state.currentAmount = action.payload
        },
        setGoodsRWA: (state, action) => {
            state.goodsRWA = action.payload
        },
    },
})

export const {
    setTokenListStore,
    setStonk100ListStore,
    setMyAcctPosList,
    setAllUsSharesList,
    setCurrentAmount,
    setGoodsRWA,
    setStonkFavoriteListStore,
    setStonkFavoriteChangeStore,
    setStonkTransactionChangeStore,
} = homeSlice.actions
export default homeSlice.reducer
