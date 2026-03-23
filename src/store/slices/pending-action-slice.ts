import type { FavoriteBatchItem } from '@/types/favorite'
import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export type PendingActionType = 'ADD_FAVORITES' | null

export interface PendingActionState {
    type: PendingActionType
    payload: {
        items?: FavoriteBatchItem[]
    } | null
}

const initialState: PendingActionState = {
    type: null,
    payload: null,
}

const pendingActionSlice = createSlice({
    name: 'pendingAction',
    initialState,
    reducers: {
        setPendingAddFavoritesAction: (
            state,
            action: PayloadAction<{ items: FavoriteBatchItem[] }>,
        ) => {
            state.type = 'ADD_FAVORITES'
            state.payload = action.payload
        },

        clearPendingAction: (state) => {
            state.type = null
            state.payload = null
        },
    },
})

export const { setPendingAddFavoritesAction, clearPendingAction } = pendingActionSlice.actions

export default pendingActionSlice.reducer
