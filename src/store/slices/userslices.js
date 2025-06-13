import { createSlice } from '@reduxjs/toolkit'

const userSlice = createSlice({
    name: 'user',
    initialState: {
        name: '刘德华',
        token: '',
    },
    reducers: {
        setUser(state, action) {
            state.name = action.payload
        },
        clearUser(state) {
            state.name = ''
            state.token = ''
        },
    },
})

export const { setUser, clearUser } = userSlice.actions
export default userSlice.reducer
