import { createSlice } from '@reduxjs/toolkit'

export const authSlice = createSlice({
    name: 'auth',
    initialState: {
        token: null,
        tokenAddress: null,
        temporaryToken: null,
        temporaryTokenAddress: null,
        tronLinkAddress: null,
        userUsedCode: '',
        userUsTradeInviteCode: '',
        searchHistory: [],
        stonksTermsConfirmation: false,
        okxWalletAddress: null,
        okxToken: null,
    },
    reducers: {
        setToken: (state, action) => {
            state.token = action.payload
        },
        setTokenAddress: (state, action) => {
            state.tokenAddress = action.payload
        },
        clearToken: (state) => {
            state.token = null
            state.tokenAddress = null
        },
        setTemporaryToken: (state, action) => {
            state.temporaryToken = action.payload
        },
        setTemporaryTokenAddress: (state, action) => {
            state.temporaryTokenAddress = action.payload
        },
        setTronLinkAddress: (state, action) => {
            state.tronLinkAddress = action.payload
        },
        setUserUsedCode: (state, action) => {
            state.userUsedCode = action.payload
        },
        setSearchHistory: (state, action) => {
            state.searchHistory = action.payload
        },
        setStonksTermsConfirmation: (state, action) => {
            state.stonksTermsConfirmation = action.payload
        },
        setOkxWalletAddress: (state, action) => {
            state.okxWalletAddress = action.payload
        },
        setOkxToken: (state, action) => {
            state.okxToken = action.payload
        },
    },
})

export const {
    setToken,
    clearToken,
    setTokenAddress,
    setTemporaryToken,
    setTemporaryTokenAddress,
    setTronLinkAddress,
    setUserUsedCode,
    setSearchHistory,
    setStonksTermsConfirmation,
    setOkxWalletAddress,
    setOkxToken,
} = authSlice.actions

export default authSlice.reducer
