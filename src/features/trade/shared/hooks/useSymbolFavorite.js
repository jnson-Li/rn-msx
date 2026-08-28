import { useCallback, useEffect, useRef, useState } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import { favoriteAdd, favoriteDelete } from '@/api/contract'
import { favoriteCheck } from '@/api/us-trade'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { useToast } from '@/hooks/useToast.jsx'

export function useSymbolFavorite({ symbol, type, initialIsFavorite }) {
    const { t } = useTranslation()
    const { requireLogin } = useRequireLogin()
    const toast = useToast()
    const [isFavorite, setIsFavorite] = useState(initialIsFavorite ?? false)
    const pendingRef = useRef(false)
    const favoritesVersion = useSelector((state) => state.favorite.favoritesVersion)

    useEffect(() => {
        setIsFavorite(initialIsFavorite ?? false)
    }, [initialIsFavorite, symbol, type])

    const fetchFavoriteStatus = useCallback(async () => {
        if (!symbol) return
        try {
            const res = await favoriteCheck({ symbol, type })
            if (res?.extra?.code === 0) {
                setIsFavorite(res.data.is_favorite)
            }
        } catch (error) {
            console.warn('[useSymbolFavorite] fetchFavoriteStatus error:', error)
        }
    }, [symbol, type])

    useFocusEffect(
        useCallback(() => {
            fetchFavoriteStatus()
        }, [fetchFavoriteStatus]),
    )

    useEffect(() => {
        if (favoritesVersion === 0) return

        fetchFavoriteStatus()
    }, [favoritesVersion, fetchFavoriteStatus])

    const handleFavoritePress = useCallback(() => {
        requireLogin(async () => {
            if (!symbol || pendingRef.current) return

            const previousValue = isFavorite
            const nextValue = !previousValue
            pendingRef.current = true
            setIsFavorite(nextValue)

            try {
                if (nextValue) {
                    await favoriteAdd({ symbol, type })
                } else {
                    await favoriteDelete({ symbol, type })
                }

                toast.show({
                    message: nextValue
                        ? t('stonks_add_to_favorites')
                        : t('trade_tutorials_tooltips_remove_from_favorites'),
                    duration: 2000,
                    position: 'center',
                    offset: -20,
                    type: 'success',
                })
                await fetchFavoriteStatus()
            } catch (error) {
                setIsFavorite(previousValue)
                toast.show({
                    message: error?.message || t('commonall_error_toast'),
                    duration: 2000,
                    position: 'center',
                    offset: -20,
                    type: 'error',
                })
                console.warn('[useSymbolFavorite] toggle favorite error:', error)
            } finally {
                pendingRef.current = false
            }
        })
    }, [symbol, type, isFavorite, requireLogin, fetchFavoriteStatus, toast, t])

    return { isFavorite, onFavoritePress: handleFavoritePress }
}
