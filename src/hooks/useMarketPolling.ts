import { useCallback, useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import { useDispatch } from 'react-redux'
import type { AppDispatch } from '@/store'
import { getMarketCategoryConfig, getMarketList } from '@/api/market-home'
import { setSceneActiveCategory } from '@/store/slices/market-slice'
import {
    fetchMarketListFailure,
    fetchMarketListStart,
    fetchMarketListSuccess,
    setCategoryConfig,
} from '@/store/slices/market-data-slice'
import type { MarketScene, SortState } from '@/types/market'

interface UseMarketPollingParams {
    scene: MarketScene
    tab: string
    category: string
    sort: SortState
    enabled: boolean
    refreshInterval?: number
}

export default function useMarketPolling({
    scene,
    tab,
    category,
    sort,
    enabled,
    refreshInterval = 5000,
}: UseMarketPollingParams) {
    const dispatch = useDispatch<AppDispatch>()
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const appStateRef = useRef(AppState.currentState)

    const clearTimer = useCallback(() => {
        if (timerRef.current) {
            clearTimeout(timerRef.current)
            timerRef.current = null
        }
    }, [])

    const fetchCategoryConfig = useCallback(async () => {
        try {
            const res = await getMarketCategoryConfig({ scene, tab })
            const categories = res.data.categories ?? []

            dispatch(
                setCategoryConfig({
                    scene,
                    tab,
                    categories,
                }),
            )

            const valid = categories.some((item) => item.key === category)
            if (!valid && categories.length > 0) {
                dispatch(
                    setSceneActiveCategory({
                        scene,
                        tab,
                        category: categories[0].key,
                    }),
                )
            }
        } catch (error) {
            console.log('[getMarketCategoryConfig error]', error)
        }
    }, [dispatch, scene, tab, category])

    const fetchList = useCallback(
        async (silent = false) => {
            try {
                if (!silent) {
                    dispatch(
                        fetchMarketListStart({
                            scene,
                            tab,
                            category,
                            sort,
                        }),
                    )
                }

                const res = await getMarketList({
                    scene,
                    tab,
                    category,
                    sortField: sort.field ?? undefined,
                    sortOrder: sort.order ?? undefined,
                })

                dispatch(
                    fetchMarketListSuccess({
                        scene,
                        tab,
                        category,
                        sort,
                        list: res.data.list ?? [],
                        total: res.data.total ?? 0,
                    }),
                )
            } catch (error: any) {
                dispatch(
                    fetchMarketListFailure({
                        scene,
                        tab,
                        category,
                        sort,
                        error: error?.message || 'Request failed',
                    }),
                )
            } finally {
                if (enabled && appStateRef.current === 'active') {
                    timerRef.current = setTimeout(() => {
                        fetchList(true)
                    }, refreshInterval)
                }
            }
        },
        [dispatch, scene, tab, category, sort, enabled, refreshInterval],
    )

    useEffect(() => {
        fetchCategoryConfig()
    }, [fetchCategoryConfig])

    useEffect(() => {
        if (!enabled) {
            clearTimer()
            return
        }

        fetchList(false)

        return clearTimer
    }, [enabled, scene, tab, category, sort.field, sort.order, fetchList, clearTimer])

    useEffect(() => {
        const sub = AppState.addEventListener('change', (nextState) => {
            appStateRef.current = nextState

            if (nextState !== 'active') {
                clearTimer()
                return
            }

            if (enabled) {
                fetchList(true)
            }
        })

        return () => sub.remove()
    }, [enabled, fetchList, clearTimer])
}
