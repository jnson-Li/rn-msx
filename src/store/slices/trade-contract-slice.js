import { createSlice } from '@reduxjs/toolkit'

const initialState = {
    currentDetail: null,
    currentConfig: null,
    accountState: {
        loading: false,
        balance: 0,
        pnlTotal: 0,
        positions: [],
        remainingTrialFund: 0,
        remainingTrialFundText: '0.00 USDT',
        availableBalance: 0,
        availableBalanceText: '0.00 USDT',
    },
}

const tradeContractSlice = createSlice({
    name: 'tradeContract',
    initialState,
    reducers: {
        setTradeContractDetail(state, action) {
            state.currentDetail = action.payload
        },
        setTradeContractConfig(state, action) {
            state.currentConfig = action.payload
        },
        patchTradeContractConfig(state, action) {
            state.currentConfig = {
                ...(state.currentConfig || {}),
                ...(action.payload || {}),
            }
        },
        setTradeContractAccountState(state, action) {
            state.accountState = {
                ...state.accountState,
                ...(action.payload || {}),
            }
        },
        resetTradeContractState(state) {
            state.currentDetail = null
            state.currentConfig = null
            state.accountState = {
                loading: false,
                balance: 0,
                pnlTotal: 0,
                positions: [],
                remainingTrialFund: 0,
                remainingTrialFundText: '0.00 USDT',
                availableBalance: 0,
                availableBalanceText: '0.00 USDT',
            }
        },
    },
})

export const {
    setTradeContractDetail,
    setTradeContractConfig,
    patchTradeContractConfig,
    setTradeContractAccountState,
    resetTradeContractState,
} = tradeContractSlice.actions

export default tradeContractSlice.reducer
