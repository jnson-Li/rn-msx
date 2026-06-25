import { createSlice } from '@reduxjs/toolkit'

import { buildWhitelistConfigMap } from '@/features/trade/shared/utils/contractV2Whitelist'

/**
 * 合约 WS v2 白名单状态。
 * configBySymbol: { 归一化symbol: { symbol, name, type, depthLevels, pricePrecision, volPrecision } }
 * 在该映射里的 symbol 表示已迁移到新合约 WS v2。
 */
const initialState = {
    status: 'idle', // idle | loading | ready | error
    fetchedAt: null,
    configBySymbol: {},
}

const contractWsV2Slice = createSlice({
    name: 'contractWsV2',
    initialState,
    reducers: {
        setContractV2WhitelistLoading(state) {
            state.status = 'loading'
        },
        setContractV2Whitelist(state, action) {
            state.configBySymbol = buildWhitelistConfigMap(action.payload)
            state.status = 'ready'
            state.fetchedAt = Date.now()
        },
        setContractV2WhitelistError(state) {
            // 拉取失败保留上一次成功的白名单，仅标记状态
            state.status = state.fetchedAt ? 'ready' : 'error'
        },
        resetContractV2Whitelist() {
            return { ...initialState }
        },
    },
})

export const {
    setContractV2WhitelistLoading,
    setContractV2Whitelist,
    setContractV2WhitelistError,
    resetContractV2Whitelist,
} = contractWsV2Slice.actions

export default contractWsV2Slice.reducer
