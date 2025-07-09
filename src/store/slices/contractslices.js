import { createSlice } from '@reduxjs/toolkit'

const contractslices = createSlice({
    name: 'contract',
    initialState: {
        stonkList: [],
        currentContract: {},
    },
    reducers: {
        setContractListStore: (state, action) => {
            state.stonkList = action.payload
        },
        setCurrentContract: (state, action) => {
            state.currentContract = action.payload
        },
    },
})

export const { setContractListStore, setCurrentContract } = contractslices.actions
export default contractslices.reducer
