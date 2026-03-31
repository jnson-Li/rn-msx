import { createSlice } from '@reduxjs/toolkit'

const homeSlice = createSlice({
    name: 'home',
    initialState: {
        myAcctPosList: [],
    },
    reducers: {
        setMyAcctPosList: (state, action) => {
            state.myAcctPosList = action.payload
        },

        setCurrentAmount: (state, action) => {
            state.currentAmount = action.payload
        },
    },
})

export const { setMyAcctPosList } = homeSlice.actions
export default homeSlice.reducer
