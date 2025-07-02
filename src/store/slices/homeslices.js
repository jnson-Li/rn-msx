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
        setStonkListStore(state, action) {
            state.stonkList = action.payload
        },
    },
})

export const { setTokenListStore, setStonkListStore } = homeSlice.actions
export default homeSlice.reducer
