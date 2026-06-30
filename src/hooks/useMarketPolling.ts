import { useCallback, useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from '@/store'
import { getMarketList } from '@/api/market-home'
import { selectMarketWsQuoteEnabled } from '@/features/market/realtime/useMarketWsQuoteEnabled'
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
    tags?: string
    sort: SortState
    enabled: boolean
    refreshInterval?: number
    refreshKey?: number
    silentRefreshKey?: number
    initialFetchSilent?: boolean
}

export default function useMarketPolling({
    scene,
    tab,
    category,
    tags = '',
    sort,
    enabled,
    refreshInterval = 5000,
    refreshKey,
    silentRefreshKey,
    initialFetchSilent = false,
}: UseMarketPollingParams) {
    const dispatch = useDispatch<AppDispatch>()
    const isWsQuoteEnabled = useSelector((state: RootState) => selectMarketWsQuoteEnabled(state))
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const appStateRef = useRef(AppState.currentState)
    const prevSilentRefreshKeyRef = useRef(silentRefreshKey)
    const pollingGenerationRef = useRef(0)

    const clearTimer = useCallback(() => {
        if (timerRef.current) {
            clearTimeout(timerRef.current)
            timerRef.current = null
        }
    }, [])

    const fetchList = useCallback(
        async (silent = false, generation = pollingGenerationRef.current) => {
            try {
                if (!silent) {
                    dispatch(
                        fetchMarketListStart({
                            scene,
                            tab,
                            category,
                            tags,
                            sort,
                        }),
                    )
                }

                const res = await getMarketList({
                    scene,
                    tab,
                    category,
                    tags,
                    sortField: sort.field ?? undefined,
                    sortOrder: sort.order ?? undefined,
                })
                const list = res.data.list ?? []
                dispatch(
                    fetchMarketListSuccess({
                        scene,
                        tab,
                        category,
                        tags,
                        sort,
                        list,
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
                        tags,
                        sort,
                        error: error?.message || 'Request failed',
                    }),
                )
            } finally {
                if (
                    !isWsQuoteEnabled &&
                    generation === pollingGenerationRef.current &&
                    enabled &&
                    appStateRef.current === 'active'
                ) {
                    clearTimer()
                    timerRef.current = setTimeout(() => {
                        fetchList(true, generation)
                    }, refreshInterval)
                }
            }
        },
        [
            clearTimer,
            dispatch,
            scene,
            tab,
            category,
            tags,
            sort,
            enabled,
            refreshInterval,
            isWsQuoteEnabled,
        ],
    )

    useEffect(() => {
        if (!isWsQuoteEnabled) return

        pollingGenerationRef.current += 1
        clearTimer()
    }, [isWsQuoteEnabled, clearTimer])

    useEffect(() => {
        if (!enabled) {
            pollingGenerationRef.current += 1
            clearTimer()
            return
        }

        pollingGenerationRef.current += 1
        const generation = pollingGenerationRef.current

        fetchList(initialFetchSilent, generation)

        return () => {
            pollingGenerationRef.current += 1
            clearTimer()
        }
    }, [
        enabled,
        scene,
        tab,
        category,
        tags,
        sort.field,
        sort.order,
        fetchList,
        clearTimer,
        refreshKey,
    ])

    useEffect(() => {
        const prevSilentRefreshKey = prevSilentRefreshKeyRef.current
        prevSilentRefreshKeyRef.current = silentRefreshKey

        if (
            !enabled ||
            typeof silentRefreshKey !== 'number' ||
            silentRefreshKey <= 0 ||
            prevSilentRefreshKey === silentRefreshKey
        ) {
            return
        }

        fetchList(true)
    }, [enabled, fetchList, silentRefreshKey])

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
