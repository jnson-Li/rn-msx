import { createSlice } from '@reduxjs/toolkit'

const initialState = {
    configByLanguage: {},
}

const userCenterSlice = createSlice({
    name: 'userCenter',
    initialState,
    reducers: {
        setUserCenterCategories(state, action) {
            const { language = 'default', categories = [] } = action.payload || {}

            state.configByLanguage[language] = {
                categories,
                updatedAt: Date.now(),
            }
        },
        clearUserCenterConfig(state) {
            state.configByLanguage = {}
        },
    },
})

export const { setUserCenterCategories, clearUserCenterConfig } = userCenterSlice.actions

export default userCenterSlice.reducer
