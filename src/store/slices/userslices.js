import { createSlice } from '@reduxjs/toolkit'

const userSlice = createSlice({
    name: 'user',
    initialState: {
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhZGRyZXNzIjoiR3N4ZnphQmVqU0Z2RVN3eW11aXNicTVOelRmQ2g2Rm5VQzFQQlpZa3puMm4iLCJjaGFpbiI6NTAxLCJleHAiOjE3NDk2MDg0NjgsImlhdCI6MTc0OTUyMjA2OCwib3JpZ19pYXQiOjE3NDk1MjIwNjgsInVzZXJJZCI6MTAxfQ.-gS-GevSITCYB0A4ogPio1yuTB7OdbxYeY7NUvJP4k0',
        chainId: '501',
        theme: 'light',
        language: {
            id: 'en',
            title: 'English',
        },
        followTheSystem: 'auto',
    },
    reducers: {
        setSecretToken: (state, action) => {
            if (state.secretToken == action.payload) return
            state.secretToken = action.payload
        },
        setTheme(state, action) {
            state.theme = action.payload
        },
        setFollowTheSystem(state, action) {
            state.followTheSystem = action.payload
        },
        setLanguage(state, action) {
            state.language = action.payload
        },
        setChainId(state, action) {
            state.chainId = action.payload
        },
        clearUser(state) {
            state.name = ''
            state.token = ''
        },
    },
})

export const { clearUser, setTheme, setLanguage, setChainId, setFollowTheSystem } =
    userSlice.actions
export default userSlice.reducer
