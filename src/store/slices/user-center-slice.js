import { createSlice } from '@reduxjs/toolkit'

const initialState = {
    configByLanguage: {},
}

const userCenterSlice = createSlice({
    name: 'userCenter',
    initialState,
    reducers: {
        setUserCenterCategories(state, action) {
            const { cacheKey, language = 'default', categories = [] } = action.payload || {}
            const key = cacheKey || language

            state.configByLanguage[key] = {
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
