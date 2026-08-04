import { useCallback, useEffect, useState } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import { favoriteAdd, favoriteDelete } from '@/api/contract'
import { favoriteCheck } from '@/api/us-trade'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { useToast } from '@/hooks/useToast.jsx'

export function useSymbolFavorite({ symbol, type }) {
    const { t } = useTranslation()
    const { requireLogin } = useRequireLogin()
    const toast = useToast()
    const [isFavorite, setIsFavorite] = useState(false)
    const favoritesVersion = useSelector((state) => state.favorite.favoritesVersion)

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
            if (!symbol) return
            if (isFavorite) {
                setIsFavorite(false)
                await favoriteDelete({ symbol, type })
                toast.show({
                    message: t('trade_tutorials_tooltips_remove_from_favorites'),
                    duration: 2000,
                    position: 'center',
                    offset: -20,
                    type: 'success',
                })
            } else {
                setIsFavorite(true)
                await favoriteAdd({ symbol, type })
                toast.show({
                    message: t('stonks_add_to_favorites'),
                    duration: 2000,
                    position: 'center',
                    offset: -20,
                    type: 'success',
                })
            }
            fetchFavoriteStatus()
        })
    }, [symbol, type, isFavorite, requireLogin, fetchFavoriteStatus, toast, t])

    return { isFavorite, onFavoritePress: handleFavoritePress }
}
