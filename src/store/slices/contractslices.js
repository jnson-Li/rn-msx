import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { getStockContractPositions } from '@/api/contract.js'

// 轮询控制器
let pollingIntervalId = null

export const updataContractPublicInfo = createAsyncThunk(
    'contract/updataContractPublicInfo',
    async (options, thunkAPI) => {
        const response = await getStockContractPositions(options)

        return response.data
    },
)

export const startPollingContractInfo = createAsyncThunk(
    'contract/startPolling',
    async ({ options, interval = 4000 }, { dispatch }) => {
        if (pollingIntervalId) {
            clearInterval(pollingIntervalId)
        }
        await dispatch(updataContractPublicInfo(options))

        // 每隔4s中刷新
        pollingIntervalId = setInterval(() => {
            dispatch(updataContractPublicInfo(options))
        }, interval)

        return { status: 'polling started' }
    },
)

export const stopPollingContractInfo = createAsyncThunk(
    'contract/stopPolling',
    async (_, thunkAPI) => {
        if (pollingIntervalId) {
            clearInterval(pollingIntervalId)
            pollingIntervalId = null
        }
        return { status: 'polling stopped' }
    },
)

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
            leverage: 1,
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
                // 如果携带 _fetchedAt 时间戳，只接受比当前更新的请求结果，防止旧请求覆盖新结果
                // const incoming = action.payload._fetchedAt
                // const current = state.currentContract?._fetchedAt
                // if (incoming !== undefined && current !== undefined && current > incoming) {
                //     return // 这是一个更早发起的请求，结果已过期，丢弃
                // }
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
    extraReducers: (builder) => {
        builder.addCase(updataContractPublicInfo.fulfilled, (state, action) => {
            //                     const newPositions = res?.data.posList || []

            //                     const existingMap = new Map(currentPositions.map((pos) => [pos.posNo, pos]))

            //                     const mergedPositions = newPositions.map((newPos) => {
            //                         const existing = existingMap.get(newPos.posNo)
            //                         return existing
            //                             ? {
            //                                   ...newPos,
            //                                   pnl: existing.pnl,
            //                                   rateReturn: existing.rateReturn,
            //                                   markPrice: existing.markPrice,
            //                               }
            //                             : newPos
            //                     })

            //                     if (JSON.stringify(mergedPositions) === JSON.stringify(currentPositions)) {
            //                         return prev // 不更新状态
            //                     }

            //                     return {
            //                         ...prev,
            //                         balance: res?.data.balance,
            //                         pnlTotal: res?.data.pnlTotal,
            //                         myPositions: mergedPositions,
            //                     }
            //                 }),
            state.contractPublicInfo.balance = action.payload.balance
            state.contractPublicInfo.pnlTotal = action.payload.pnlTotal
            state.contractPublicInfo.myPositions = action.payload.posList
        })
        builder.addCase(updataContractPublicInfo.rejected, (state, action) => {
            // console.log('[ 持仓列表失败 ] >', action)
        })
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
    setContractSelected,
    setResolution,
    setRealtimeData,
    setSubscriptionStatus,
    setSubscriptionError,
    setComputedPositions,
} = contractslices.actions

export default contractslices.reducer
