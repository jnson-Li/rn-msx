import { createSlice } from '@reduxjs/toolkit'

import { buildWhitelistConfigMap } from '@/features/trade/shared/utils/contractV2Whitelist'

/**
 * 现货订单簿 v2（撮合）白名单。
 * configBySymbol 内的 symbol 走增量 @order_book_update；不在名单内走 v1 假盘全量。
 */
const initialState = {
    status: 'idle', // idle | loading | ready | error
    fetchedAt: null,
    configBySymbol: {},
}

const spotOrderBookV2Slice = createSlice({
    name: 'spotOrderBookV2',
    initialState,
    reducers: {
        setSpotOrderBookV2WhitelistLoading(state) {
            state.status = 'loading'
        },
        setSpotOrderBookV2Whitelist(state, action) {
            state.configBySymbol = buildWhitelistConfigMap(action.payload)
            state.status = 'ready'
            state.fetchedAt = Date.now()
        },
        setSpotOrderBookV2WhitelistError(state) {
            state.status = state.fetchedAt ? 'ready' : 'error'
        },
        resetSpotOrderBookV2Whitelist() {
            return { ...initialState }
        },
    },
})

export const {
    setSpotOrderBookV2WhitelistLoading,
    setSpotOrderBookV2Whitelist,
    setSpotOrderBookV2WhitelistError,
    resetSpotOrderBookV2Whitelist,
} = spotOrderBookV2Slice.actions

export default spotOrderBookV2Slice.reducer
