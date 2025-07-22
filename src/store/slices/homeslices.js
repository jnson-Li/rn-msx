import { createSlice } from '@reduxjs/toolkit'

const homeSlice = createSlice({
    name: 'home',
    initialState: {
        tokenList: [],
        stonkList: [],
        allUsSharesList: [],
        myAcctPosList: [],
        allUsSharesList: [],
        currentAmount: {
            pnlTotal: '0',
            pnlRate: '0',
        },
    },
    reducers: {
        setTokenListStore(state, action) {
            state.tokenList = action.payload
        },
        setStonk100ListStore(state, action) {
            state.stonkList = action.payload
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
    },
})

export const {
    setTokenListStore,
    setStonk100ListStore,
    setMyAcctPosList,
    setAllUsSharesList,
    setCurrentAmount,
} = homeSlice.actions
export default homeSlice.reducer
