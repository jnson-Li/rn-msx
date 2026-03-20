import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export interface AppFlagsState {
    hasOpenedBefore: boolean
}

const initialState: AppFlagsState = {
    hasOpenedBefore: false,
}

const appSlice = createSlice({
    name: 'appFlags',
    initialState,
    reducers: {
        setHasOpenedBefore: (state, action: PayloadAction<boolean>) => {
            state.hasOpenedBefore = action.payload
        },
    },
})

export const { setHasOpenedBefore } = appSlice.actions

export default appSlice.reducer
