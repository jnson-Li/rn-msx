import { useCallback, useEffect, useState } from 'react'
import { View, ActivityIndicator } from 'react-native'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { getLoginHistoryList } from '@/api/auth'

const PAGE_SIZE = 10

/**
 * 登录历史分页数据 Hook
 *
 * 封装登录历史列表的数据获取、分页、刷新等逻辑，
 * 同时提供列表配套的 keyExtractor / Footer / Empty 组件
 */
export default function useLoginHistory() {
    const [loginData, setLoginData] = useState([])
    const [refreshing, setRefreshing] = useState(true)
    const [loadingMore, setLoadingMore] = useState(false)
    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(true)

    const fetchLoginData = useCallback(async (pageIndex, isRefresh = false) => {
        if (isRefresh) setRefreshing(true)
        else setLoadingMore(true)
        try {
            const res = await getLoginHistoryList({ pageIndex, pageSize: PAGE_SIZE })
            if (res?.extra?.code !== 0) {
                setHasMore(false)
                return
            }
            const newList = res.data.list || []
            const total = res.data.total || 0
            setHasMore(
                total > 0 ? pageIndex * PAGE_SIZE < total : newList.length >= PAGE_SIZE,
            )
            setLoginData((prev) => (isRefresh ? newList : [...prev, ...newList]))
        } catch (err) {
            if (isRefresh) setLoginData([])
            setHasMore(false)
        } finally {
            if (isRefresh) setRefreshing(false)
            else setLoadingMore(false)
        }
    }, [])

    useEffect(() => {
        fetchLoginData(1, true)
    }, [fetchLoginData])

    const onRefresh = useCallback(() => {
        setPage(1)
        fetchLoginData(1, true)
    }, [fetchLoginData])

    const onEndReached = useCallback(() => {
        if (refreshing || loadingMore || !hasMore) return
        const next = page + 1
        setPage(next)
        fetchLoginData(next, false)
    }, [refreshing, loadingMore, hasMore, page, fetchLoginData])

    const loginKeyExtractor = useCallback(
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

    const renderLoginEmpty = useCallback(() => {
        if (refreshing) return null
        return <EmptyDataComponent showEmpty={true} />
    }, [refreshing])

    return {
        loginData,
        refreshing,
        loadingMore,
        hasMore,
        onRefresh,
        onEndReached,
        loginKeyExtractor,
        renderFooter,
        renderLoginEmpty,
    }
}
