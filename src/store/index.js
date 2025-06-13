import AsyncStorage from '@react-native-async-storage/async-storage'
import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { persistStore, persistReducer } from 'redux-persist'
import userSlice from './slices/userslices.js'

const rootReducer = combineReducers({
    user: userSlice,
})

const persistConfig = {
    key: 'root',
    storage: AsyncStorage,
    whitelist: ['user'], // 需要持久化的模块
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

export { appStore, persistor }
