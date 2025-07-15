import { createSlice } from '@reduxjs/toolkit'

const globleslices = createSlice({
    name: 'globle',
    initialState: {
        keyboardHeight: 0,
        isBiometricAvailable: Boolean,
    },
    reducers: {
        setKeyboardHeight(state, action) {
            state.keyboardHeight = action.payload
        },
        setIsBiometricAvailable: (state, action) => {
            if (action.payload === state.isBiometricAvailable) return
            state.isBiometricAvailable = action.payload
        },
    },
})

export const { setKeyboardHeight, setIsBiometricAvailable } = globleslices.actions
export default globleslices.reducer
