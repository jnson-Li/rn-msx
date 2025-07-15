import { createSlice } from '@reduxjs/toolkit'

const contractslices = createSlice({
    name: 'contract',
    initialState: {
        stonkList: [],
        currentContract: {},
        contractOrderType: 'limit', // limit = 1, market = 2
        contractUserInfo: {},
        contractMarginMode: 1, // 1 全仓 2 逐仓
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
        setContractUserInfo: (state, action) => {
            state.contractUserInfo = action.payload
        },
        setContractMarginMode: (state, action) => {
            state.contractMarginMode = action.payload
        },
    },
})

export const {
    setContractListStore,
    setCurrentContract,
    setContractOrderType,
    setContractUserInfo,
    setContractMarginMode,
} = contractslices.actions
export default contractslices.reducer
