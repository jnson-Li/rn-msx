import { useCallback, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { addUserFavorites } from '@/api/favorite'
import { setPendingAddFavoritesAction } from '@/store/slices/pending-action-slice'
import { addFavoriteSymbols } from '@/store/slices/favorite-slice'
import { syncFavoriteMarketList } from '@/utils/syncFavoriteMarketList'
import { navigationRef } from '@/navigation/navigation'

const normalizeFavoriteItems = (items) => {
    const uniqueItems = new Map()

    items.forEach((item) => {
        const symbol = item?.symbol
        if (!symbol) return

        const type = Number(item?.type ?? 1)
        const uniqueKey = `${symbol}:${type}`

        if (!uniqueItems.has(uniqueKey)) {
            uniqueItems.set(uniqueKey, {
                symbol,
                type,
            })
        }
    })

    return Array.from(uniqueItems.values())
}

export const useRequireLogin = () => {
    const dispatch = useDispatch()
    const [submittingFavorites, setSubmittingFavorites] = useState(false)

    const { isLoggedIn } = useSelector((state) => state.user)

    const requireLogin = useCallback(
        (onAuthedAction, redirectTo, onRequireAuth) => {
            if (isLoggedIn) {
                onAuthedAction?.()
                return true
            }

            Promise.resolve(onRequireAuth?.()).finally(() => {
                if (navigationRef.isReady()) {
                    navigationRef.navigate('Login', redirectTo || undefined)
                }
            })

            return false
        },
        [isLoggedIn],
    )

    const submitFavoriteItems = useCallback(
        async (items, favoriteListParams) => {
            const normalizedItems = normalizeFavoriteItems(items)

            if (!normalizedItems.length) return

            const runSubmit = async () => {
                try {
                    setSubmittingFavorites(true)

                    await addUserFavorites({ items: normalizedItems })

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
                        dispatch(addFavoriteSymbols(normalizedItems.map((item) => item.symbol)))
                    }
                } finally {
                    setSubmittingFavorites(false)
                }
            }

            return requireLogin(runSubmit, undefined, () => {
                dispatch(
                    setPendingAddFavoritesAction({
                        items: normalizedItems,
                        favoriteListParams,
                    }),
                )
            })
        },
        [dispatch, requireLogin],
    )

    return {
        requireLogin,
        isLoggedIn,
        submittingFavorites,
        submitFavoriteItems,
    }
}
