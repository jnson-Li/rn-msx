import { useCallback, useEffect, useState } from 'react'
import { View, ActivityIndicator } from 'react-native'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { getSecurityHistoryList } from '@/api/auth'

const PAGE_SIZE = 10

/**
 * 安全操作历史分页数据 Hook
 *
 * 封装安全操作历史列表的数据获取、分页、刷新等逻辑，
 * 同时提供列表配套的 keyExtractor / Footer / Empty 组件
 */
export default function useSecurityHistory() {
    const [securityData, setSecurityData] = useState([])
    const [refreshing, setRefreshing] = useState(true)
    const [loadingMore, setLoadingMore] = useState(false)
    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(true)

    const fetchSecurityData = useCallback(async (pageIndex, isRefresh = false) => {
        if (isRefresh) setRefreshing(true)
        else setLoadingMore(true)
        try {
            const res = await getSecurityHistoryList({ pageIndex, pageSize: PAGE_SIZE })
            if (res?.extra?.code !== 0) {
                setHasMore(false)
                return
            }
            const newList = res.data.list || []
            const total = res.data.total || 0
            setHasMore(
                total > 0 ? pageIndex * PAGE_SIZE < total : newList.length >= PAGE_SIZE,
            )
            setSecurityData((prev) => (isRefresh ? newList : [...prev, ...newList]))
        } catch (err) {
            if (isRefresh) setSecurityData([])
            setHasMore(false)
        } finally {
            if (isRefresh) setRefreshing(false)
            else setLoadingMore(false)
        }
    }, [])

    useEffect(() => {
        fetchSecurityData(1, true)
    }, [fetchSecurityData])

    const onRefresh = useCallback(() => {
        setPage(1)
        fetchSecurityData(1, true)
    }, [fetchSecurityData])

    const onEndReached = useCallback(() => {
        if (refreshing || loadingMore || !hasMore) return
        const next = page + 1
        setPage(next)
        fetchSecurityData(next, false)
    }, [refreshing, loadingMore, hasMore, page, fetchSecurityData])

    const securityKeyExtractor = useCallback(
        (item, index) => String(item.id != null ? item.id : index),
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

    const renderSecurityEmpty = useCallback(() => {
        if (refreshing) return null
        return <EmptyDataComponent showEmpty={true} />
    }, [refreshing])

    return {
        securityData,
        refreshing,
        loadingMore,
        hasMore,
        onRefresh,
        onEndReached,
        securityKeyExtractor,
        renderFooter,
        renderSecurityEmpty,
    }
}
