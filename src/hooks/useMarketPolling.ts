import { useCallback, useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import { useDispatch } from 'react-redux'
import type { AppDispatch } from '@/store'
import { getMarketList } from '@/api/market-home'
import {
    fetchMarketListFailure,
    fetchMarketListStart,
    fetchMarketListSuccess,
} from '@/store/slices/market-data-slice'
import type { MarketScene, SortState } from '@/types/market'

interface UseMarketPollingParams {
    scene: MarketScene
    tab: string
    category: string
    sort: SortState
    enabled: boolean
    refreshInterval?: number
    refreshKey?: number
}

export default function useMarketPolling({
    scene,
    tab,
    category,
    sort,
    enabled,
    refreshInterval = 5000,
    refreshKey,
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
                console.log('[ Market List Response ] >', res.data.list.length)
                dispatch(
                    fetchMarketListSuccess({
                        scene,
                        tab,
                        category,
                        sort,
                        list: res.data.list ?? [],
                        total: res.data.total ?? 0,
                        preserveListOnEmpty: silent,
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
        if (!enabled) {
            clearTimer()
            return
        }

        fetchList(false)

        return clearTimer
    }, [enabled, scene, tab, category, sort.field, sort.order, fetchList, clearTimer, refreshKey])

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
