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
        contractMarginMode: 1, // 已舍弃
        contractUserConfig: {
            coType: null,
            leverage: null,
            marginMode: 1, // 1 全仓 2 逐仓
        }, // 用户配置
        contractPublicInfo: {
            balance: null, //余额
            pnlTotal: null, //总盈亏
        },
        contractSelected: 0,
        resolution: '15m',
    },
    reducers: {
        setContractListStore: (state, action) => {
            state.stonkList = action.payload
        },
        setCurrentContract: (state, action) => {
            if (typeof action.payload === 'function') {
                state.currentContract = action.payload(state.currentContract)
            } else {
                state.currentContract = action.payload
            }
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
            if (typeof action.payload === 'function') {
                state.contractUserConfig = action.payload(state.contractUserConfig)
            } else {
                state.contractUserConfig = action.payload
            }
        },
        setContractPublicInfo: (state, action) => {
            if (typeof action.payload === 'function') {
                state.contractPublicInfo = action.payload(state.contractPublicInfo)
            } else {
                state.contractPublicInfo = action.payload
            }
        },
        setContractSelected: (state, action) => {
            state.contractSelected = action.payload
        },
        setResolution: (state, action) => {
            state.resolution = action.payload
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
    setContractSelected,
    setResolution,
} = contractslices.actions
export default contractslices.reducer
