import { createSlice } from '@reduxjs/toolkit'

const homeSlice = createSlice({
    name: 'home',
    initialState: {
        tokenList: [],
        stonkList: [],
        allUsSharesList: [],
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
    },
})

export const { setTokenListStore, setStonk100ListStore, setAllUsSharesList } = homeSlice.actions
export default homeSlice.reducer
