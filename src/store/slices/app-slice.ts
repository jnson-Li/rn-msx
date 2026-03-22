import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export interface AppFlagsState {
    hasOpenedBefore: boolean
    splashDelayLastShownAt: number | null
}

const initialState: AppFlagsState = {
    hasOpenedBefore: false,
    splashDelayLastShownAt: null,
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
    },
})

export const { setHasOpenedBefore, setSplashDelayLastShownAt } = appSlice.actions

export default appSlice.reducer
