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
const rootReducer = combineReducers({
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
})

type RootReducerState = ReturnType<typeof rootReducer>

const persistConfig: PersistConfig<RootReducerState> = {
    key: 'root',
    storage: AsyncStorage,
    whitelist: ['user', 'favorite', 'pendingAction', 'appFlags'],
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
export type RootState = ReturnType<typeof appStore.getState>
export type AppDispatch = typeof appStore.dispatch
