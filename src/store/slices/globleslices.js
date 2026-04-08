import { createSlice } from '@reduxjs/toolkit'

const globleslices = createSlice({
    name: 'globle',
    initialState: {
        keyboardHeight: 0,
        isBiometricAvailable: Boolean,
        /** 钱包 H5 全屏等场景由 H5 请求隐藏底部 Tab，仅 Wallet 页聚焦时写入 */
        walletH5TabBarHidden: false,
    },
    reducers: {
        setKeyboardHeight(state, action) {
            state.keyboardHeight = action.payload
        },
        setIsBiometricAvailable: (state, action) => {
            if (action.payload === state.isBiometricAvailable) return
            state.isBiometricAvailable = action.payload
        },
        setWalletH5TabBarHidden: (state, action) => {
            state.walletH5TabBarHidden = Boolean(action.payload)
        },
    },
})

export const { setKeyboardHeight, setIsBiometricAvailable, setWalletH5TabBarHidden } =
    globleslices.actions
export default globleslices.reducer
