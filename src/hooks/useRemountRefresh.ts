// useRemountRefresh.ts
import { useState, useRef, useCallback, useEffect } from 'react'

type Opts = {
    enabled?: boolean // 是否启用下拉刷新（默认 true）
    minSpinnerMs?: number // 刷新指示器最短显示时长（默认 400ms）
}

export function useRemountRefresh(opts: Opts = {}) {
    const { enabled = true, minSpinnerMs = 1200 } = opts
    const [refreshKey, setRefreshKey] = useState(0)
    const [refreshing, setRefreshing] = useState(false)
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    const triggerRefresh = useCallback(() => {
        if (!enabled) return
        setRefreshing(true)
        setRefreshKey((k) => k + 1)
        if (timerRef.current) clearTimeout(timerRef.current)
        timerRef.current = setTimeout(() => setRefreshing(false), minSpinnerMs)
    }, [enabled, minSpinnerMs])

    const stopRefreshing = useCallback(() => {
        if (timerRef.current) clearTimeout(timerRef.current)
        setRefreshing(false)
    }, [])

    useEffect(
        () => () => {
            if (timerRef.current) clearTimeout(timerRef.current)
        },
        [],
    )

    const refreshControlProps = {
        refreshing,
        onRefresh: triggerRefresh,
        enabled,
    }

    return { refreshKey, refreshing, triggerRefresh, stopRefreshing, refreshControlProps }
}
