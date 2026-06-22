import { useState, useCallback, useEffect, useRef } from 'react'

const appendUniqueItems = (current, nextItems, getItemKey) => {
    const prev = Array.isArray(current) ? current : []
    if (!getItemKey || nextItems.length === 0) {
        return [...prev, ...nextItems]
    }

    const existingKeys = new Set(prev.map(getItemKey))
    const uniqueNextItems = nextItems.filter((item) => {
        const key = getItemKey(item)
        if (existingKeys.has(key)) return false
        existingKeys.add(key)
        return true
    })

    return [...prev, ...uniqueNextItems]
}

export function useLoadMore(fetchFunction, options = {}) {
    const {
        initialPageIndex = 1,
        initialPageSize = 10,
        formatter = (res) => res?.data?.list || [],
        getItemKey,
        getHasMore,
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
    const loadingRef = useRef(false)
    const refreshingRef = useRef(false)
    const initialLoadCompleteRef = useRef(false)
    const paginationRef = useRef(pagination)
    const extraParamsRef = useRef(extraParams)

    const syncPagination = useCallback((nextPagination) => {
        paginationRef.current = nextPagination
        setPagination(nextPagination)
    }, [])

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
            if (loadingRef.current && !isRefresh) {
                return []
            }

            loadingRef.current = true
            const loadingState = isRefresh ? setRefreshing : setLoading
            loadingState(true)

            // 如果是刷新，先清空数据
            if (isRefresh) {
                initialLoadCompleteRef.current = false
                refreshingRef.current = true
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
                    setData((current) => appendUniqueItems(current, formatted, getItemKey))
                }

                setHasMore(
                    getHasMore
                        ? getHasMore(res, formatted, paginationParams)
                        : formatted.length >= paginationParams.PageSize,
                )
                return formatted
            } catch (err) {
                console.error('请求失败:', err)
                return []
            } finally {
                loadingRef.current = false
                loadingState(false)
                if (isRefresh) {
                    refreshingRef.current = false
                    initialLoadCompleteRef.current = true
                }
            }
        },
        [fetchFunction, formatter, getItemKey, getHasMore],
    )

    // 加载更多
    const loadMore = useCallback(
        async (additionalParams = {}) => {
            if (
                !initialLoadCompleteRef.current ||
                !hasMore ||
                loading ||
                loadingRef.current ||
                refreshingRef.current
            ) {
                return
            }

            const currentPagination = paginationRef.current
            const nextPageIndex = currentPagination.PageIndex + 1
            const nextPaginationParams = {
                ...currentPagination,
                PageIndex: nextPageIndex,
            }

            paginationRef.current = nextPaginationParams
            await fetchData(nextPaginationParams, additionalParams)
            syncPagination(nextPaginationParams)
        },
        [hasMore, loading, fetchData, syncPagination],
    )

    // 刷新
    const onRefresh = useCallback(
        async (additionalParams = {}) => {
            const initialPaginationParams = {
                PageIndex: initialPageIndex,
                PageSize: initialPageSize,
            }
            paginationRef.current = initialPaginationParams
            await fetchData(initialPaginationParams, additionalParams, true)
            syncPagination(initialPaginationParams)
            setHasMore(true)
        },
        [initialPageIndex, initialPageSize, fetchData, syncPagination],
    )

    // 更新额外参数并重新加载数据
    const updateParams = useCallback(
        async (newParams, shouldRefresh = true) => {
            const merged = { ...extraParamsRef.current, ...newParams }
            extraParamsRef.current = merged
            setExtraParams(merged)

            if (shouldRefresh) {
                await onRefresh()
            }
        },
        [onRefresh],
    )

    // 重置所有数据和参数
    const reset = useCallback(
        async (newParams = {}) => {
            const mergedParams = { ...initialParams, ...newParams }
            const initialPaginationParams = {
                PageIndex: initialPageIndex,
                PageSize: initialPageSize,
            }

            initialLoadCompleteRef.current = false
            refreshingRef.current = true
            extraParamsRef.current = mergedParams
            paginationRef.current = initialPaginationParams

            setExtraParams(mergedParams)
            setData([])
            setHasMore(true)
            syncPagination(initialPaginationParams)

            await fetchData(initialPaginationParams, {}, true)
        },
        [initialParams, initialPageIndex, initialPageSize, fetchData, syncPagination],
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
            const initialPaginationParams = {
                PageIndex: initialPageIndex,
                PageSize: initialPageSize,
            }
            paginationRef.current = initialPaginationParams
            syncPagination(initialPaginationParams)
            fetchData(initialPaginationParams, {}, true)
        }
    }, [immediate, initialPageIndex, initialPageSize, fetchData, syncPagination])

    const patchData = useCallback((patcher) => {
        setData((current) => patcher(Array.isArray(current) ? current : []))
    }, [])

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
        patchData,
    }
}
