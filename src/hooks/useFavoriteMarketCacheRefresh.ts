import { useCallback, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from '@/store'
import { clearMarketTabData } from '@/store/slices/market-data-slice'
import type { MarketScene } from '@/types/market'

interface Params {
    scenes?: Array<Extract<MarketScene, 'home' | 'market'>>
    refreshKey?: number
    watchAuthChange?: boolean
}

const DEFAULT_SCENES: Array<Extract<MarketScene, 'home' | 'market'>> = ['home', 'market']

export default function useFavoriteMarketCacheRefresh({
    scenes = DEFAULT_SCENES,
    refreshKey,
    watchAuthChange = true,
}: Params = {}) {
    const dispatch = useDispatch<AppDispatch>()
    const isLoggedIn = useSelector((state: RootState) => state.user.isLoggedIn)
    const favoritesVersion = useSelector((state: RootState) => state.favorite.favoritesVersion)
    const prevIsLoggedInRef = useRef(isLoggedIn)
    const prevFavoritesVersionRef = useRef(favoritesVersion)

    const invalidateFavoriteCaches = useCallback(() => {
        scenes.forEach((scene) => {
            dispatch(
                clearMarketTabData({
                    scene,
                    tab: 'favorites',
                }),
            )
        })
    }, [dispatch, scenes])

    useEffect(() => {
        if (!watchAuthChange) return

        const prevIsLoggedIn = prevIsLoggedInRef.current

        if (prevIsLoggedIn !== isLoggedIn) {
            invalidateFavoriteCaches()
            prevIsLoggedInRef.current = isLoggedIn
        }
    }, [invalidateFavoriteCaches, isLoggedIn, watchAuthChange])

    useEffect(() => {
        if (typeof refreshKey !== 'number' || refreshKey <= 0) return

        invalidateFavoriteCaches()
    }, [invalidateFavoriteCaches, refreshKey])

    useEffect(() => {
        const prevFavoritesVersion = prevFavoritesVersionRef.current

        if (prevFavoritesVersion !== favoritesVersion) {
            invalidateFavoriteCaches()
            prevFavoritesVersionRef.current = favoritesVersion
        }
    }, [favoritesVersion, invalidateFavoriteCaches])
}
