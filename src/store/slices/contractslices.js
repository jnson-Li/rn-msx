import { createSlice } from '@reduxjs/toolkit'

const contractslices = createSlice({
    name: 'contract',
    initialState: {
        stonkList: [],
        currentContract: {},
        contractOrderType: 'limit', // limit = 1, market = 2
    },
    reducers: {
        setContractListStore: (state, action) => {
            state.stonkList = action.payload
        },
        setCurrentContract: (state, action) => {
            state.currentContract = action.payload
        },
        setContractOrderType: (state, action) => {
            state.contractOrderType = action.payload
        },
    },
})

export const { setContractListStore, setCurrentContract, setContractOrderType } =
    contractslices.actions
export default contractslices.reducer
