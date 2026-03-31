import { createSlice } from '@reduxjs/toolkit'

const dealSlice = createSlice({
    name: 'deal',
    initialState: {
        stonkList: [],
        myAcctPosList: [],
        goodsRWA: {},
    },
    reducers: {
        setStonk100ListStore: (state, action) => {
            state.stonkList = action.payload
        },

        setMyAcctPosList: (state, action) => {
            state.myAcctPosList = action.payload
        },

        setGoodsRWA: (state, action) => {
            state.goodsRWA = action.payload
        },
    },
})

export const { setStonk100ListStore, setMyAcctPosList, setGoodsRWA } = dealSlice.actions
export default dealSlice.reducer
