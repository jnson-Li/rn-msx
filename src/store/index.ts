import AsyncStorage from '@react-native-async-storage/async-storage'
import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { persistStore, persistReducer, PersistConfig } from 'redux-persist'
import globleslices from './slices/globleslices.js'
import userSlice from './slices/userslices.js'
import homeSlice from './slices/homeslices.js'
import contractSlice from './slices/contractslices.js'
import authSlice from './slices/auth-slice.js'
import dealSlice from './slices/dealslices.js'
import marketSlice from './slices/market-slice'
import marketDataSlice from './slices/market-data-slice'
import favoriteSlice from './slices/favorite-slice'
import pendingActionSlice from './slices/pending-action-slice'
import appFlagsSlice from './slices/app-slice'
import tradeContractSlice from './slices/trade-contract-slice'
import userCenterSlice from './slices/user-center-slice'
import contractWsV2Slice from './slices/contract-ws-v2-slice'
import spotOrderBookV2Slice from './slices/spot-orderbook-v2-slice'

const RESET_APP_SESSION = 'app/resetSession'

const combinedReducer = combineReducers({
    user: userSlice,
    home: homeSlice,
    contract: contractSlice,
    globle: globleslices,
    auth: authSlice,
    deal: dealSlice,
    market: marketSlice,
    marketData: marketDataSlice,
    favorite: favoriteSlice,
    pendingAction: pendingActionSlice,
    appFlags: appFlagsSlice,
    tradeContract: tradeContractSlice,
    userCenter: userCenterSlice,
    contractWsV2: contractWsV2Slice,
    spotOrderBookV2: spotOrderBookV2Slice,
})

type RootReducerState = ReturnType<typeof combinedReducer>

export const resetAppSession = () =>
    ({
        type: RESET_APP_SESSION,
    }) as const

const rootReducer = (state: RootReducerState | undefined, action: { type: string }) => {
    if (action.type === RESET_APP_SESSION) {
        const initialState = combinedReducer(undefined, { type: '@@INIT' })

        if (!state) {
            return initialState
        }

        return {
            ...initialState,
            user: {
                ...initialState.user,
                theme: state.user.theme,
                language: state.user.language,
                chainId: state.user.chainId,
                isFirstLaunch: state.user.isFirstLaunch,
                loginOrRegister: state.user.loginOrRegister,
                followTheSystem: state.user.followTheSystem,
                biometricIdentification: state.user.biometricIdentification,
                validatorApp: state.user.validatorApp,
                isFirstOpenApp: state.user.isFirstOpenApp,
                period: state.user.period,
                contractHeaderActiveTab: state.user.contractHeaderActiveTab,
                contractPortfolioFilterByCurrentSymbol:
                    state.user.contractPortfolioFilterByCurrentSymbol,
                oneClickCloseConfirm: state.user.oneClickCloseConfirm ?? true,
                priceColorMode: state.user.priceColorMode,
                priceColorConfig: state.user.priceColorConfig,
                appType: state.user.appType,
            },
            appFlags: state.appFlags,
            // 合约 / 现货订单簿 v2 白名单与登录态无关：登出/切号不清空，避免重新登录后
            // Bootstrap 未重挂导致白名单空窗、v2 误走 v1。
            contractWsV2: state.contractWsV2,
            spotOrderBookV2: state.spotOrderBookV2,
        }
    }

    return combinedReducer(state, action)
}

const persistConfig: PersistConfig<RootReducerState> = {
    key: 'root',
    storage: AsyncStorage,
    whitelist: ['user', 'favorite', 'pendingAction', 'appFlags', 'contract'],
}

const persistedReducer = persistReducer(persistConfig, rootReducer)

const appStore = configureStore({
    reducer: persistedReducer,
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({
            serializableCheck: false, // 否则 redux-persist 会报错
        }),
})

const persistor = persistStore(appStore)
// persistor.purge()

export { appStore, persistor }
export type RootState = ReturnType<typeof appStore.getState>
export type AppDispatch = typeof appStore.dispatch
