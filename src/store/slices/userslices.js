import { createSlice } from '@reduxjs/toolkit'

const userSlice = createSlice({
    name: 'user',
    initialState: {
        token: '',
        userInfo: {},
        isLoggedIn: false,
        chainId: '501',
        theme: 'light',
        language: {
            id: 'en',
            title: 'English',
        },
        followTheSystem: 'auto',
        biometricIdentification: false,
        validatorApp: false,
        isKyc: false,
        isFirstOpenApp: false,
        period: '15m',
        contractHeaderActiveTab: 0,
    },
    reducers: {
        setToken: (state, action) => {
            state.token = action.payload
        },
        setUserInfo: (state, action) => {
            state.userInfo = action.payload
        },
        setIsLoggedIn: (state, action) => {
            state.isLoggedIn = action.payload
        },
        setTheme(state, action) {
            state.theme = action.payload
        },
        setFollowTheSystem(state, action) {
            state.followTheSystem = action.payload
        },
        setLanguage(state, action) {
            state.language = action.payload
        },
        setChainId(state, action) {
            state.chainId = action.payload
        },
        setBiometricIdentification(state, action) {
            state.biometricIdentification = action.payload
        },
        setValidatorApp(state, action) {
            state.validatorApp = action.payload
        },
        setIsKyc(state, action) {
            state.isKyc = action.payload
        },
        setIsFirstOpenApp(state, action) {
            state.isFirstOpenApp = action.payload
        },
        setPeriod(state, action) {
            state.period = action.payload
        },
        clearUser: (state) => {
            state.userInfo = {}
            state.token = ''
            state.isLoggedIn = false
        },
        setContractHeaderActiveTab: (state, action) => {
            state.contractHeaderActiveTab = action.payload
        },
    },
})

export const {
    clearUser,
    setToken,
    setUserInfo,
    setIsLoggedIn,
    setTheme,
    setLanguage,
    setChainId,
    setFollowTheSystem,
    setBiometricIdentification,
    setValidatorApp,
    setIsKyc,
    setIsFirstOpenApp,
    setPeriod,
    setContractHeaderActiveTab,
} = userSlice.actions
export default userSlice.reducer
