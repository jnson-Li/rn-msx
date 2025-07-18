import { createSlice } from '@reduxjs/toolkit'

const homeSlice = createSlice({
    name: 'home',
    initialState: {
        tokenList: [],
        stonkList: [],
    },
    reducers: {
        setTokenListStore(state, action) {
            state.tokenList = action.payload
        },
        setStonk100ListStore(state, action) {
            state.stonkList = action.payload
        },
    },
})

export const { setTokenListStore, setStonk100ListStore } = homeSlice.actions
export default homeSlice.reducer
