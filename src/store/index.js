import AsyncStorage from '@react-native-async-storage/async-storage'
import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { persistStore, persistReducer, createTransform } from 'redux-persist'
import globleslices from './slices/globleslices.js'
import userSlice from './slices/userslices.js'
import homeSlice from './slices/homeslices.js'
import contractSlice from './slices/contractslices.js'
import authSlice from './slices/auth-slice.js'
import dealSlice from './slices/dealslices.js'
const rootReducer = combineReducers({
    user: userSlice,
    home: homeSlice,
    contract: contractSlice,
    globle: globleslices,
    auth: authSlice,
    deal: dealSlice,
})

const safePersist = createTransform(
    (inboundState) => inboundState,
    (outboundState) => {
        // 首次无数据时返回初始值
        if (outboundState === undefined) {
            return rootReducer(undefined, {}) // 获取初始状态
        }
        return outboundState
    },
)

const persistConfig = {
    key: 'root',
    storage: AsyncStorage,
    whitelist: ['user'], // 需要持久化的模块
    // debug: true, // 打印持久化日志
    //transforms: [safePersist], // 添加安全转换
    // stateReconciler: (state, inboundState) => {
    //     if (!inboundState) return state // 无数据时保留初始状态
    //     return { ...state, ...inboundState }
    // },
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
// persistor.subscribe(() => {
//     console.log('Rehydrated state:', appStore.getState())
// })

export { appStore, persistor }
