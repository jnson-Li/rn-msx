import { createSlice } from '@reduxjs/toolkit'

const globleslices = createSlice({
    name: 'globle',
    initialState: {
        keyboardHeight: 0,
    },
    reducers: {
        setKeyboardHeight(state, action) {
            state.keyboardHeight = action.payload
        },
    },
})

export const { setKeyboardHeight } = globleslices.actions
export default globleslices.reducer
