import { useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { RootState, AppDispatch } from '@/store'
import { clearPendingAction } from '@/store/slices/pending-action-slice'
import { addFavoriteSymbols } from '@/store/slices/favorite-slice'
import { addUserFavorites } from '@/api/favorite'
import { syncFavoriteMarketList } from '@/utils/syncFavoriteMarketList'

export default function useReplayPendingAction() {
    const dispatch = useDispatch<AppDispatch>()
    const pendingAction = useSelector((state: RootState) => state.pendingAction)

    const replayPendingAction = useCallback(async () => {
        if (pendingAction.type === 'ADD_FAVORITES') {
            const items = pendingAction.payload?.items ?? []
            const favoriteListParams = pendingAction.payload?.favoriteListParams

            if (items.length) {
                await addUserFavorites({ items })
                if (favoriteListParams) {
                    await Promise.all(
                        ['home', 'market'].map((scene) =>
                            syncFavoriteMarketList(dispatch, {
                                ...favoriteListParams,
                                scene,
                            }),
                        ),
                    )
                } else {
                    dispatch(addFavoriteSymbols(items.map((item: any) => item.symbol)))
                }
            }

            dispatch(clearPendingAction())
        }
    }, [dispatch, pendingAction])

    return {
        replayPendingAction,
    }
}
