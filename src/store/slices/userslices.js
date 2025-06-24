import { createSlice } from '@reduxjs/toolkit'

const userSlice = createSlice({
    name: 'user',
    initialState: {
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhZGRyZXNzIjoiR3N4ZnphQmVqU0Z2RVN3eW11aXNicTVOelRmQ2g2Rm5VQzFQQlpZa3puMm4iLCJjaGFpbiI6NTAxLCJleHAiOjE3NDk2MDg0NjgsImlhdCI6MTc0OTUyMjA2OCwib3JpZ19pYXQiOjE3NDk1MjIwNjgsInVzZXJJZCI6MTAxfQ.-gS-GevSITCYB0A4ogPio1yuTB7OdbxYeY7NUvJP4k0',
        name: '刘德华',
        theme: 'light',
        language: 'en',
        age: '',
    },
    reducers: {
        setSecretToken: (state, action) => {
            if (state.secretToken == action.payload) return
            state.secretToken = action.payload
        },
        setUser(state, action) {
            state.name = action.payload
        },
        setTheme(state, action) {
            state.theme = action.payload
        },
        setLanguage(state, action) {
            state.language = action.payload
        },
        clearUser(state) {
            state.name = ''
            state.token = ''
        },
    },
})

export const { setUser, clearUser, setTheme, setLanguage } = userSlice.actions
export default userSlice.reducer
