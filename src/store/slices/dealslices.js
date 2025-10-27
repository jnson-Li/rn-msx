import { createSlice } from '@reduxjs/toolkit'

const dealSlice = createSlice({
    name: 'deal',
    initialState: {
        myAcctPosList: [],
        goodsRWA: {},
    },
    reducers: {
        setMyAcctPosList: (state, action) => {
            state.myAcctPosList = action.payload
        },

        setGoodsRWA: (state, action) => {
            state.goodsRWA = action.payload
        },
    },
})

export const { setMyAcctPosList, setGoodsRWA } = dealSlice.actions
export default dealSlice.reducer
