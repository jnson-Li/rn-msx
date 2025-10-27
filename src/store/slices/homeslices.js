import { createSlice } from '@reduxjs/toolkit'

const homeSlice = createSlice({
    name: 'home',
    initialState: {
        stonkList: [],
        myAcctPosList: [],
    },
    reducers: {
        setStonk100ListStore(state, action) {
            state.stonkList = action.payload
        },

        setMyAcctPosList: (state, action) => {
            state.myAcctPosList = action.payload
        },

        setCurrentAmount: (state, action) => {
            state.currentAmount = action.payload
        },
    },
})

export const { setStonk100ListStore, setMyAcctPosList } = homeSlice.actions
export default homeSlice.reducer
