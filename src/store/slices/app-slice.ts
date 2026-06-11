import { createSlice, PayloadAction } from '@reduxjs/toolkit'

/** `/api/v1/xcard/user/v2/location` 返回的 data 全文，随 appFlags 持久化 */
export type RegionLocationDetail = Record<string, unknown> | undefined
export type AppSysConfig = Record<string, unknown> | undefined
export type HomeBannerConfig = Record<string, unknown>[] | undefined
export type TradeDefaultSymbolsByMode = Record<string, string>

export interface AppFlagsState {
    hasOpenedBefore: boolean
    splashDelayLastShownAt: number | null
    appSysConfig: AppSysConfig
    homeBannerConfig: HomeBannerConfig
    // [REGION-RWA-FILTER] 回退：删字段、initial、reducer、export 中的 region 相关
    /** 接口返回的 countryCode，用于美国等地区隐藏 RWA 相关品类；持久化后冷启动可先按上次结果过滤 */
    regionCountryCode: string | undefined
    /** 地区接口返回的完整 data，供业务读取更多字段 */
    regionLocationDetail: RegionLocationDetail
    /** 最近一次成功拉取地区信息的时间戳 */
    regionLocationFetchedAt: number | null
    /** 交易页各模式默认 symbol，由启动期预拉取并持久化 */
    tradeDefaultSymbolsByMode: TradeDefaultSymbolsByMode
}

const initialState: AppFlagsState = {
    hasOpenedBefore: false,
    splashDelayLastShownAt: null,
    appSysConfig: undefined,
    homeBannerConfig: undefined,
    regionCountryCode: undefined, // [REGION-RWA-FILTER]
    regionLocationDetail: undefined,
    regionLocationFetchedAt: null,
    tradeDefaultSymbolsByMode: {},
}

const appSlice = createSlice({
    name: 'appFlags',
    initialState,
    reducers: {
        setHasOpenedBefore: (state, action: PayloadAction<boolean>) => {
            state.hasOpenedBefore = action.payload
        },
        setSplashDelayLastShownAt: (state, action: PayloadAction<number | null>) => {
            state.splashDelayLastShownAt = action.payload
        },
        setAppSysConfig: (state, action: PayloadAction<AppSysConfig>) => {
            state.appSysConfig = action.payload
        },
        setHomeBannerConfig: (state, action: PayloadAction<HomeBannerConfig>) => {
            state.homeBannerConfig = action.payload
        },
        // [REGION-RWA-FILTER]
        setRegionCountryCode: (state, action: PayloadAction<string | undefined>) => {
            state.regionCountryCode = action.payload
        },
        setRegionLocationDetail: (state, action: PayloadAction<RegionLocationDetail>) => {
            state.regionLocationDetail = action.payload
        },
        setRegionLocationFetchedAt: (state, action: PayloadAction<number | null>) => {
            state.regionLocationFetchedAt = action.payload
        },
        setTradeDefaultSymbolsByMode: (state, action: PayloadAction<TradeDefaultSymbolsByMode>) => {
            state.tradeDefaultSymbolsByMode = {
                ...state.tradeDefaultSymbolsByMode,
                ...action.payload,
            }
        },
    },
})

// [REGION-RWA-FILTER] setRegionCountryCode
export const {
    setHasOpenedBefore,
    setSplashDelayLastShownAt,
    setAppSysConfig,
    setHomeBannerConfig,
    setRegionCountryCode,
    setRegionLocationDetail,
    setRegionLocationFetchedAt,
    setTradeDefaultSymbolsByMode,
} = appSlice.actions

export default appSlice.reducer
