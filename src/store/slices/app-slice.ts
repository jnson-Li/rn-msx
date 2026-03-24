import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export interface AppFlagsState {
    hasOpenedBefore: boolean
    splashDelayLastShownAt: number | null
    // [REGION-RWA-FILTER] 回退：删字段、initial、reducer、export 中的 region 相关
    /** 接口返回的 countryCode，用于美国等地区隐藏 RWA 相关品类；持久化后冷启动可先按上次结果过滤 */
    regionCountryCode: string | undefined
}

const initialState: AppFlagsState = {
    hasOpenedBefore: false,
    splashDelayLastShownAt: null,
    regionCountryCode: undefined, // [REGION-RWA-FILTER]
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
        // [REGION-RWA-FILTER]
        setRegionCountryCode: (state, action: PayloadAction<string | undefined>) => {
            state.regionCountryCode = action.payload
        },
    },
})

// [REGION-RWA-FILTER] setRegionCountryCode
export const { setHasOpenedBefore, setSplashDelayLastShownAt, setRegionCountryCode } =
    appSlice.actions

export default appSlice.reducer
