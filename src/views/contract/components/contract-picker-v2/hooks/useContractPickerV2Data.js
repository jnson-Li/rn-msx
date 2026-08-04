import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { getMarketList } from '@/api/market-home'
import { selectMarketWsQuoteEnabled } from '@/features/market/realtime/useMarketWsQuoteEnabled'

// 按 Tab/分类/标签/排序 生成缓存 key（不含 keyword，搜索只走本地过滤）
function makeCacheKey(primaryTab, category, tag, sortState) {
    return [
        primaryTab,
        category || 'none',
        tag || 'none',
        sortState?.field || 'none',
        sortState?.order || 'none',
    ].join(':')
}

function normalizeText(value) {
    return String(value ?? '')
        .trim()
        .toLowerCase()
}

function patchFavoriteStatus(item, nextFavorite) {
    return {
        ...item,
        is_favorite: nextFavorite ? 1 : 0,
        isFavorite: nextFavorite ? 1 : 0,
    }
}

// symbol + product 唯一标识一条品种
function isSameMarketIdentity(left, right) {
    const leftProduct = Number(left?.product ?? left?.favoriteType ?? left?.type ?? 0)
    const rightProduct = Number(right?.product ?? right?.favoriteType ?? right?.type ?? 0)

    return (
        String(left?.symbol ?? '') === String(right?.symbol ?? '') && leftProduct === rightProduct
    )
}

/** 拉取市场列表：多路缓存、轮询刷新、本地搜索、收藏乐观更新 */
export default function useContractPickerV2Data({
    primaryTab,
    category,
    tag,
    sortState,
    keyword,
    enabled, // 弹窗可见时才请求/轮询
}) {
    const isWsQuoteEnabled = useSelector(selectMarketWsQuoteEnabled)
    const [cacheMap, setCacheMap] = useState({})
    const pollingTimerRef = useRef(null)
    const requestVersionRef = useRef(0) // 丢弃过期响应，避免快速切换 Tab 数据错乱
    const activeKey = useMemo(
        () => makeCacheKey(primaryTab, category, tag, sortState),
        [category, primaryTab, sortState?.field, sortState?.order, tag],
    )

    const fetchData = useCallback(
        async ({ silent = false } = {}) => {
            const requestVersion = requestVersionRef.current + 1
            requestVersionRef.current = requestVersion

            setCacheMap((prev) => {
                const prevEntry = prev[activeKey] ?? {
                    list: [],
                    total: 0,
                    loading: false,
                    error: null,
                }

                if (silent) return prev // 轮询不触发 loading

                return {
                    ...prev,
                    [activeKey]: {
                        ...prevEntry,
                        loading: true,
                        error: null,
                    },
                }
            })

            try {
                const response = await getMarketList({
                    scene: 'market',
                    tab: primaryTab,
                    category,
                    tags: tag || undefined,
                    sortField: sortState?.field ?? undefined,
                    sortOrder: sortState?.order ?? undefined,
                })

                const nextList = Array.isArray(response?.data?.list) ? response.data.list : []
                const total = Number(response?.data?.total ?? nextList.length)

                if (requestVersionRef.current !== requestVersion) return

                setCacheMap((prev) => ({
                    ...prev,
                    [activeKey]: {
                        list: nextList,
                        total,
                        loading: false,
                        error: null,
                        lastUpdated: Date.now(),
                    },
                }))
            } catch (error) {
                if (requestVersionRef.current !== requestVersion) return

                setCacheMap((prev) => ({
                    ...prev,
                    [activeKey]: {
                        ...(prev[activeKey] ?? { list: [], total: 0 }),
                        loading: false,
                        error: error?.message || 'Request failed',
                        lastUpdated: Date.now(),
                    },
                }))
            }
        },
        [activeKey, category, primaryTab, sortState?.field, sortState?.order, tag],
    )

    // 筛选条件变化或弹窗打开时拉取
    useEffect(() => {
        if (!enabled) return undefined

        fetchData()
    }, [enabled, fetchData])

    // v1：弹窗可见时每 5 秒静默刷新价格；v2 价格走 miniTicker WS
    useEffect(() => {
        if (!enabled || isWsQuoteEnabled) return undefined

        if (pollingTimerRef.current) {
            clearInterval(pollingTimerRef.current)
        }

        pollingTimerRef.current = setInterval(() => {
            fetchData({ silent: true })
        }, 5000)

        return () => {
            if (pollingTimerRef.current) {
                clearInterval(pollingTimerRef.current)
                pollingTimerRef.current = null
            }
        }
    }, [enabled, fetchData, isWsQuoteEnabled])

    const activeEntry = cacheMap[activeKey] ?? {
        list: [],
        total: 0,
        loading: false,
        error: null,
    }

    // 搜索不参与接口，在已拉取的 list 上本地过滤
    const filteredList = useMemo(() => {
        const normalizedKeyword = normalizeText(keyword)
        if (!normalizedKeyword) return activeEntry.list

        return activeEntry.list.filter((item) => {
            const symbol = normalizeText(item?.symbol)
            const name = normalizeText(item?.name)
            const nameZh = normalizeText(item?.nameZh)

            return (
                symbol.includes(normalizedKeyword) ||
                name.includes(normalizedKeyword) ||
                nameZh.includes(normalizedKeyword)
            )
        })
    }, [activeEntry.list, keyword])

    // 收藏乐观更新：同步所有缓存分片；自选列表取消收藏则移除该行
    const mutateFavorite = useCallback((targetItem, nextFavorite) => {
        setCacheMap((prev) => {
            const nextState = {}

            Object.entries(prev).forEach(([key, entry]) => {
                const isFavoritesScope = key.startsWith('favorites:')
                const nextList = []

                entry.list.forEach((item) => {
                    if (!isSameMarketIdentity(item, targetItem)) {
                        nextList.push(item)
                        return
                    }

                    if (!nextFavorite && isFavoritesScope) {
                        return
                    }

                    nextList.push(patchFavoriteStatus(item, nextFavorite))
                })

                nextState[key] = {
                    ...entry,
                    list: nextList,
                }
            })

            return nextState
        })
    }, [])

    return {
        list: filteredList,
        rawList: activeEntry.list,
        loading: activeEntry.loading,
        error: activeEntry.error,
        total: activeEntry.total,
        refetch: fetchData,
        mutateFavorite,
    }
}
