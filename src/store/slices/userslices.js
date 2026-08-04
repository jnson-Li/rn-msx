import { createSlice } from '@reduxjs/toolkit'
import { DEFAULT_PRICE_COLOR_MODE, getPriceColorModeConfig } from '@/utils/priceColorMode'

const getResolvedPriceColorConfig = (mode, theme) => {
    const config = getPriceColorModeConfig(mode, theme)
    return {
        upColor: config.upColor,
        downColor: config.downColor,
    }
}

const userSlice = createSlice({
    name: 'user',
    initialState: {
        token: '',
        userInfo: {},
        isLoggedIn: false,
        chainId: '501',
        theme: 'dark',
        language: {
            id: 'en',
            title: 'English',
        },
        isFirstLaunch: true,
        loginOrRegister: 'register',
        followTheSystem: 'dark',
        biometricIdentification: false,
        validatorApp: false,
        isKyc: false,
        isFirstOpenApp: false,
        period: '15m',
        contractHeaderActiveTab: 0,
        /** 合约底部「持仓 / 当前委托」是否仅展示当前交易对；随 user slice 持久化 */
        contractPortfolioFilterByCurrentSymbol: false,
        /** 一键平仓是否需要二次确认；随 user slice 持久化 */
        oneClickCloseConfirm: true,
        priceColorMode: DEFAULT_PRICE_COLOR_MODE.id,
        priceColorConfig: getResolvedPriceColorConfig(DEFAULT_PRICE_COLOR_MODE.id, 'dark'),
        showBalance: false,
        appType: '',
        userType: null,
    },
    reducers: {
        setToken: (state, action) => {
            state.token = action.payload
        },
        setUserInfo: (state, action) => {
            // 未登录时拒绝回写，避免登出后在途请求把头像等用户信息重新灌进 store
            if (!state.isLoggedIn) return
            state.userInfo = action.payload
            const priceColorMode = action.payload?.preference?.price_color_mode
            const oneClickClose = action.payload?.preference?.one_click_close
            if (priceColorMode) {
                const config = getPriceColorModeConfig(priceColorMode, state.theme)
                state.priceColorMode = config.id
                state.priceColorConfig = getResolvedPriceColorConfig(config.id, state.theme)
            }
            if (oneClickClose === 0 || oneClickClose === 1) {
                state.oneClickCloseConfirm = oneClickClose === 1
            }
        },
        setIsLoggedIn: (state, action) => {
            state.isLoggedIn = action.payload
        },
        setTheme(state, action) {
            state.theme = action.payload
            state.priceColorConfig = getResolvedPriceColorConfig(
                state.priceColorMode,
                action.payload,
            )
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
        setShowBalance(state, action) {
            state.showBalance = action.payload
        },
        clearUser: (state) => {
            state.userInfo = {}
            state.token = ''
            state.isLoggedIn = false
            state.userType = null
        },
        setContractHeaderActiveTab: (state, action) => {
            state.contractHeaderActiveTab = action.payload
        },
        setContractPortfolioFilterByCurrentSymbol: (state, action) => {
            state.contractPortfolioFilterByCurrentSymbol = action.payload
        },
        setOneClickCloseConfirm: (state, action) => {
            state.oneClickCloseConfirm = action.payload
            state.userInfo = {
                ...state.userInfo,
                preference: {
                    ...(state.userInfo?.preference || {}),
                    one_click_close: action.payload ? 1 : 0,
                },
            }
        },
        setPriceColorMode: (state, action) => {
            const config = getPriceColorModeConfig(action.payload, state.theme)
            state.priceColorMode = config.id
            state.priceColorConfig = getResolvedPriceColorConfig(config.id, state.theme)
            state.userInfo = {
                ...state.userInfo,
                preference: {
                    ...(state.userInfo?.preference || {}),
                    price_color_mode: config.id,
                },
            }
        },
        setFirstLaunch: (state, action) => {
            state.isFirstLaunch = action.payload
        },
        setLoginOrRegister: (state, action) => {
            state.loginOrRegister = action.payload
        },
        setAppType: (state, action) => {
            state.appType = action.payload
        },
        setUserType: (state, action) => {
            state.userType = action.payload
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
    setContractPortfolioFilterByCurrentSymbol,
    setOneClickCloseConfirm,
    setPriceColorMode,
    setShowBalance,
    setFirstLaunch,
    setLoginOrRegister,
    setAppType,
    setUserType,
} = userSlice.actions
export default userSlice.reducer
