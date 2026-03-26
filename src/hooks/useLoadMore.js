import { useState, useCallback, useEffect, useRef } from 'react'

export function useLoadMore(fetchFunction, options = {}) {
    const {
        initialPageIndex = 1,
        initialPageSize = 10,
        formatter = (res) => res?.data?.list || [],
        immediate = true,
        initialParams = {}, // 初始额外参数
    } = options

    const [data, setData] = useState([])
    const [pagination, setPagination] = useState({
        PageIndex: initialPageIndex,
        PageSize: initialPageSize,
    })
    const [loading, setLoading] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [hasMore, setHasMore] = useState(true)
    const [extraParams, setExtraParams] = useState(initialParams) // 额外参数状态

    // 使用ref记录是否已初始化和最新状态
    const initialized = useRef(false)
    const paginationRef = useRef(pagination)
    const extraParamsRef = useRef(extraParams)

    // 同步更新ref
    useEffect(() => {
        paginationRef.current = pagination
    }, [pagination])

    useEffect(() => {
        extraParamsRef.current = extraParams
    }, [extraParams])

    // 稳定的fetchData函数
    const fetchData = useCallback(
        async (paginationParams, additionalParams = {}, isRefresh = false) => {
            const loadingState = isRefresh ? setRefreshing : setLoading
            loadingState(true)

            // 如果是刷新，先清空数据
            if (isRefresh) {
                setData([])
            }

            try {
                const finalParams = {
                    ...extraParamsRef.current,
                    ...additionalParams,
                    ...paginationParams,
                }

                const res = await fetchFunction(finalParams)
                const rawFormatted = formatter(res)
                const formatted = Array.isArray(rawFormatted) ? rawFormatted : []

                // 简化逻辑：刷新时直接设置新数据，加载更多时追加
                if (isRefresh) {
                    setData(formatted)
                } else {
                    setData((current) => [...(Array.isArray(current) ? current : []), ...formatted])
                }

                setHasMore(formatted.length >= paginationParams.PageSize)
                return formatted
            } catch (err) {
                console.error('请求失败:', err)
                return []
            } finally {
                loadingState(false)
            }
        },
        [fetchFunction, formatter],
    )

    // 加载更多
    const loadMore = useCallback(
        async (additionalParams = {}) => {
            if (!hasMore || loading) return

            const currentPagination = paginationRef.current
            const nextPageIndex = currentPagination.PageIndex + 1
            const nextPaginationParams = {
                ...currentPagination,
                PageIndex: nextPageIndex,
            }

            await fetchData(nextPaginationParams, additionalParams)
            setPagination(nextPaginationParams)
        },
        [hasMore, loading, fetchData],
    )

    // 刷新
    const onRefresh = useCallback(
        async (additionalParams = {}) => {
            const initialPaginationParams = {
                PageIndex: initialPageIndex,
                PageSize: initialPageSize,
            }
            await fetchData(initialPaginationParams, additionalParams, true)
            setPagination(initialPaginationParams)
            setHasMore(true)
        },
        [initialPageIndex, initialPageSize, fetchData],
    )

    // 更新额外参数并重新加载数据
    const updateParams = useCallback(
        async (newParams, shouldRefresh = true) => {
            setExtraParams((prev) => ({ ...prev, ...newParams }))

            if (shouldRefresh) {
                setTimeout(() => {
                    onRefresh()
                }, 0)
            }
        },
        [onRefresh],
    )

    // 重置所有数据和参数
    const reset = useCallback(
        async (newParams = {}) => {
            setExtraParams({ ...initialParams, ...newParams })
            setData([])
            setHasMore(true)

            const initialPaginationParams = {
                PageIndex: initialPageIndex,
                PageSize: initialPageSize,
            }
            setPagination(initialPaginationParams)

            setTimeout(() => {
                fetchData(initialPaginationParams, {}, true)
            }, 0)
        },
        [initialParams, initialPageIndex, initialPageSize, fetchData],
    )

    // 手动触发加载（支持自定义参数）
    const manualLoad = useCallback(
        async (customParams = {}, isRefresh = false) => {
            const currentPagination = isRefresh
                ? { PageIndex: initialPageIndex, PageSize: initialPageSize }
                : paginationRef.current

            await fetchData(currentPagination, customParams, isRefresh)

            if (isRefresh) {
                setPagination({ PageIndex: initialPageIndex, PageSize: initialPageSize })
                setHasMore(true)
            }
        },
        [initialPageIndex, initialPageSize, fetchData],
    )

    // 初始加载
    useEffect(() => {
        if (immediate && !initialized.current) {
            initialized.current = true
            fetchData(
                {
                    PageIndex: initialPageIndex,
                    PageSize: initialPageSize,
                },
                {},
                true,
            )
        }
    }, [immediate, initialPageIndex, initialPageSize])

    return {
        data,
        loadMore,
        refreshing,
        onRefresh,
        loadingMore: loading,
        hasMore,
        pagination,
        extraParams,
        updateParams,
        reset,
        manualLoad,
    }
}
