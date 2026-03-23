import { useCallback, useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import { useDispatch } from 'react-redux'
import { getLocalCategoryConfig, getSceneMainTabKeys } from '@/constants/market'
import type { AppDispatch } from '@/store'
import { getMarketCategoryConfig, getMarketList } from '@/api/market-home'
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

    const fetchCategoryConfigVisibility = useCallback(async () => {
        const tabKeys = getSceneMainTabKeys(scene)

        await Promise.all(
            tabKeys.map(async (tabKey) => {
                const localCategories = getLocalCategoryConfig(scene, tabKey)

                try {
                    const res = await getMarketCategoryConfig({ scene, tab: tabKey })
                    const remoteCategories = res.data.categories ?? []
                    const remoteCategoryKeys = new Set(remoteCategories.map((item) => item.key))
                    const categories =
                        remoteCategories.length === 0
                            ? localCategories
                            : localCategories.filter((item) => remoteCategoryKeys.has(item.key))

                    dispatch(
                        setCategoryConfig({
                            scene,
                            tab: tabKey,
                            categories,
                        }),
                    )
                } catch (error) {
                    dispatch(
                        setCategoryConfig({
                            scene,
                            tab: tabKey,
                            categories: localCategories,
                        }),
                    )
                    console.log('[getMarketCategoryConfig error]', scene, tabKey, error)
                }
            }),
        )
    }, [dispatch, scene])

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
                    clearTimer()
                    timerRef.current = setTimeout(() => {
                        fetchList(true)
                    }, refreshInterval)
                }
            }
        },
        [clearTimer, dispatch, scene, tab, category, sort, enabled, refreshInterval],
    )

    useEffect(() => {
        if (!enabled) return

        fetchCategoryConfigVisibility()
    }, [enabled, fetchCategoryConfigVisibility])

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
