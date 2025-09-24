import { createSlice } from '@reduxjs/toolkit'

const contractslices = createSlice({
    name: 'contract',
    initialState: {
        stonkList: [],
        currentContract: {
            baseSymbol: '',
            diffValue: '',
            favoriteId: 0,
            holdMarginRate: '',
            is_favorite: null,
            leverTypes: null,
            price: '',
            name: '',
            quoteSymbol: '',
            symbol: '',
            unitQuantity: '',
            upDownsScope: '',
            type: null,
            volPrecision: '',
        },
        contractOrderType: 'limit', // limit = 1, market = 2
        contractUserInfo: {},
        contractLimitOrderInfo: {},
        contractMarketOrderInfo: {},
        contractMarginMode: 1, // 已舍弃
        contractUserConfig: {
            coType: null,
            leverage: null,
            marginMode: 1, // 1 全仓 2 逐仓
        }, // 用户配置
        contractPublicInfo: {
            balance: null, //余额
            pnlTotal: null, //总盈亏
            myPositions: null, //原有持仓
            computedPositions: null, //更新后持仓
        },
        contractSelected: '',
        resolution: '15m',
        realtimeData: null, //存储订阅的实时数据
        subscriptionStatus: 'idle', // 'idle', 'subscribing', 'subscribed', 'error'
        subscriptionError: null, // 订阅错误信息
    },
    reducers: {
        setContractListStore: (state, action) => {
            state.stonkList = action.payload
        },
        setCurrentContract: (state, action) => {
            if (typeof action.payload === 'function') {
                state.currentContract = action.payload(state.currentContract)
            } else {
                state.currentContract = action.payload
            }
        },
        updateCurrentContractFields: (state, action) => {
            const updates = action.payload
            Object.keys(updates).forEach((key) => {
                if (key in state.currentContract) {
                    state.currentContract[key] = updates[key]
                }
            })
        },
        setContractOrderType: (state, action) => {
            state.contractOrderType = action.payload
        },
        setContractUserInfo: (state, action) => {
            state.contractUserInfo = action.payload
        },
        setContractLimitOrderInfo: (state, action) => {
            state.contractLimitOrderInfo = action.payload
        },
        setContractMarketOrderInfo: (state, action) => {
            state.contractMarketOrderInfo = action.payload
        },
        setContractMarginMode: (state, action) => {
            state.contractMarginMode = action.payload
        },
        setContractUserConfig: (state, action) => {
            if (typeof action.payload === 'function') {
                state.contractUserConfig = action.payload(state.contractUserConfig)
            } else {
                state.contractUserConfig = action.payload
            }
        },
        setContractPublicInfo: (state, action) => {
            if (typeof action.payload === 'function') {
                state.contractPublicInfo = action.payload(state.contractPublicInfo)
            } else {
                state.contractPublicInfo = action.payload
            }
        },

        updataContractPublicInfo: (state, action) => {
            const updates = action.payload
            if (Array.isArray(state.contractPublicInfo.myPositions)) {
                state.contractPublicInfo.myPositions = state.contractPublicInfo.myPositions.map(
                    (position) => {
                        // （批量更新）
                        if (Array.isArray(updates)) {
                            const updateForPosition = updates.find(
                                (update) => update.symbol === position.symbol,
                            )
                            if (updateForPosition) {
                                return {
                                    ...position,
                                    ...(updateForPosition.markPrice !== undefined && {
                                        markPrice: updateForPosition.markPrice,
                                    }),
                                    ...(updateForPosition.pnl !== undefined && {
                                        pnl: updateForPosition.pnl,
                                    }),
                                    ...(updateForPosition.rateReturn !== undefined && {
                                        rateReturn: updateForPosition.rateReturn,
                                    }),
                                }
                            }
                            return position
                        }
                    },
                )
            }
        },
        setContractSelected: (state, action) => {
            state.contractSelected = action.payload
        },
        setResolution: (state, action) => {
            state.resolution = action.payload
        },
        setRealtimeData: (state, action) => {
            state.realtimeData = action.payload
        },
        setSubscriptionStatus: (state, action) => {
            state.subscriptionStatus = action.payload
        },
        setSubscriptionError: (state, action) => {
            state.subscriptionError = action.payload
        },
        setComputedPositions: (state, action) => {
            if (typeof action.payload === 'function') {
                state.contractPublicInfo.computedPositions = action.payload(
                    state.contractPublicInfo.computedPositions,
                )
            } else {
                state.contractPublicInfo.computedPositions = action.payload
            }
        },
    },
})

export const {
    setContractListStore,
    setCurrentContract,
    updateCurrentContractFields,
    setContractOrderType,
    setContractUserInfo,
    setContractLimitOrderInfo,
    setContractMarketOrderInfo,
    setContractMarginMode,
    setContractPublicInfo,
    setContractUserConfig,
    updataContractPublicInfo,
    setContractSelected,
    setResolution,
    setRealtimeData,
    setSubscriptionStatus,
    setSubscriptionError,
    setComputedPositions,
} = contractslices.actions
export default contractslices.reducer
