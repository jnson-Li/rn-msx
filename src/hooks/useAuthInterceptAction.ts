import { Alert } from 'react-native'
import { useCallback, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigation } from '@react-navigation/native'
import type { RootState, AppDispatch } from '@/store'
import { setPendingAddFavoritesAction } from '@/store/slices/pending-action-slice'
import { addFavoriteSymbols } from '@/store/slices/favorite-slice'
import { addUserFavorites, getUserFavorites } from '@/api/favorite'
import { replaceFavoriteSymbols } from '@/store/slices/favorite-slice'

export default function useAuthInterceptAction() {
    const dispatch = useDispatch<AppDispatch>()
    const navigation = useNavigation<any>()
    const [submittingFavorites, setSubmittingFavorites] = useState(false)

    const hasOpenedBefore = useSelector((state: RootState) => state.appFlags.hasOpenedBefore)

    const isLoggedIn = useSelector((state: RootState) => {
        return !!state.user?.isLoggedIn
    })

    const redirectToAuth = useCallback(() => {
        if (!hasOpenedBefore) {
            navigation.navigate('Register')
        } else {
            navigation.navigate('Login')
        }
    }, [hasOpenedBefore, navigation])

    const interceptAddFavorites = useCallback(
        async (symbols: string[]) => {
            const uniqueSymbols = Array.from(new Set(symbols))

            if (!uniqueSymbols.length) return

            if (!isLoggedIn) {
                Alert.alert('Login required', 'Please log in first to add favorites.', [
                    { text: 'Cancel', style: 'cancel' },
                    {
                        text: 'Confirm',
                        onPress: () => {
                            dispatch(setPendingAddFavoritesAction({ symbols: uniqueSymbols }))
                            redirectToAuth()
                        },
                    },
                ])
                return
            }

            try {
                setSubmittingFavorites(true)

                await addUserFavorites({ symbols: uniqueSymbols })

                // 先本地合并，保证 UI 立刻有反馈
                dispatch(addFavoriteSymbols(uniqueSymbols))

                // 再重新从后端拉一次，和服务端对齐
                const favoritesRes = await getUserFavorites()
                dispatch(replaceFavoriteSymbols(favoritesRes.data.symbols ?? []))
            } finally {
                setSubmittingFavorites(false)
            }
        },
        [dispatch, isLoggedIn, redirectToAuth],
    )

    return {
        isLoggedIn,
        submittingFavorites,
        interceptAddFavorites,
    }
}
