import { createSlice } from '@reduxjs/toolkit'

const contractslices = createSlice({
    name: 'contract',
    initialState: {
        stonkList: [],
        currentContract: {},
        contractOrderType: 'limit', // limit = 1, market = 2
        contractUserInfo: {},
        contractLimitOrderInfo: {},
        contractMarketOrderInfo: {},
        contractMarginMode: 1, // 1 全仓 2 逐仓
        contractUserConfig: {
            coType: null,
            leverage: null,
            marginMode: null,
        }, // 用户配置
        contractPublicInfo: {},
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
        setContractLimitOrderInfo: (state, action) => {
            state.contractLimitOrderInfo = action.payload
        },
        setContractMarketOrderInfo: (state, action) => {
            state.contractMarketOrderInfo = action.payload
        },
        setContractMarginMode: (state, action) => {
            state.contractMarginMode = action.payload
        },
        setContractUserConfig: (state, action) => {
            state.contractUserConfig = action.payload
        },
        setContractPublicInfo: (state, action) => {
            state.contractPublicInfo = action.payload
        },
    },
})

export const {
    setContractListStore,
    setCurrentContract,
    setContractOrderType,
    setContractUserInfo,
    setContractLimitOrderInfo,
    setContractMarketOrderInfo,
    setContractMarginMode,
    setContractPublicInfo,
    setContractUserConfig,
} = contractslices.actions
export default contractslices.reducer
