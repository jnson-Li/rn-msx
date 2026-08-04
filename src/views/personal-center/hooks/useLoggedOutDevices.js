import { useCallback, useEffect, useState } from 'react'
import { View, ActivityIndicator } from 'react-native'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { getLoggedOutDevices } from '@/api/auth'

const PAGE_SIZE = 10

/**
 * 已退出设备分页数据 Hook
 *
 * 封装已退出设备列表的数据获取、分页、刷新等逻辑，
 * 同时提供列表配套的 keyExtractor / Footer / Empty 组件
 */
export default function useLoggedOutDevices() {
    const [loggedOutData, setLoggedOutData] = useState([])
    const [refreshing, setRefreshing] = useState(true)
    const [loadingMore, setLoadingMore] = useState(false)
    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(true)

    const fetchLoggedOutData = useCallback(async (pageIndex, isRefresh = false) => {
        if (isRefresh) setRefreshing(true)
        else setLoadingMore(true)
        try {
            const res = await getLoggedOutDevices({ pageIndex, pageSize: PAGE_SIZE })
            if (res?.extra?.code !== 0) {
                setHasMore(false)
                return
            }
            const newList = res.data.list || []
            const total = res.data.total || 0
            setHasMore(
                total > 0 ? pageIndex * PAGE_SIZE < total : newList.length >= PAGE_SIZE,
            )
            setLoggedOutData((prev) => (isRefresh ? newList : [...prev, ...newList]))
        } catch (err) {
            if (isRefresh) setLoggedOutData([])
            setHasMore(false)
        } finally {
            if (isRefresh) setRefreshing(false)
            else setLoadingMore(false)
        }
    }, [])

    useEffect(() => {
        fetchLoggedOutData(1, true)
    }, [fetchLoggedOutData])

    const onRefresh = useCallback(() => {
        setPage(1)
        fetchLoggedOutData(1, true)
    }, [fetchLoggedOutData])

    const onEndReached = useCallback(() => {
        if (refreshing || loadingMore || !hasMore) return
        const next = page + 1
        setPage(next)
        fetchLoggedOutData(next, false)
    }, [refreshing, loadingMore, hasMore, page, fetchLoggedOutData])

    const loggedOutKeyExtractor = useCallback(
        (item, index) => String(item.session_id != null ? item.session_id : index),
        [],
    )

    const renderFooter = useCallback(() => {
        if (!loadingMore) return null
        return (
            <View className="items-center justify-center py-4">
                <ActivityIndicator size="small" color="#999" />
            </View>
        )
    }, [loadingMore])

    const renderLoggedOutEmpty = useCallback(() => {
        if (refreshing) return null
        return <EmptyDataComponent showEmpty={true} />
    }, [refreshing])

    return {
        loggedOutData,
        refreshing,
        loadingMore,
        hasMore,
        onRefresh,
        onEndReached,
        loggedOutKeyExtractor,
        renderFooter,
        renderLoggedOutEmpty,
    }
}
