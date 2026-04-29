import { useCallback, useState } from 'react'

const DEFAULT_PAGE_SIZE = 10

const useContractHistoryPagination = (fetchPage) => {
    const [data, setData] = useState([])
    const [refreshing, setRefreshing] = useState(false)
    const [loadingMore, setLoadingMore] = useState(false)
    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(true)

    const requestPage = useCallback(
        async (nextPage, mode = 'refresh') => {
            const isRefresh = mode === 'refresh'
            const setLoading = isRefresh ? setRefreshing : setLoadingMore

            setLoading(true)
            try {
                const list = await fetchPage({
                    page: nextPage,
                    pageSize: DEFAULT_PAGE_SIZE,
                })
                const safeList = Array.isArray(list) ? list : []

                setData((current) => (isRefresh ? safeList : [...current, ...safeList]))
                setPage(nextPage)
                setHasMore(safeList.length >= DEFAULT_PAGE_SIZE)
            } catch (_) {
                if (isRefresh) {
                    setData([])
                    setPage(1)
                    setHasMore(true)
                }
            } finally {
                setLoading(false)
            }
        },
        [fetchPage],
    )

    const onRefresh = useCallback(async () => {
        await requestPage(1, 'refresh')
    }, [requestPage])

    const onEndReached = useCallback(async () => {
        if (refreshing || loadingMore || !hasMore) return
        await requestPage(page + 1, 'append')
    }, [hasMore, loadingMore, page, refreshing, requestPage])

    return {
        data,
        refreshing,
        loadingMore,
        hasMore,
        onRefresh,
        onEndReached,
    }
}

export default useContractHistoryPagination
