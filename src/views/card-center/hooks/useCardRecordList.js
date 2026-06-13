import { useCallback, useMemo, useRef, useState } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import dayjs from 'dayjs'
import { getCardCouponCenterRecords } from '@/api/card'
import { CARD_STATUS, CARD_TYPE, TYPE_KEY_TO_VALUE } from './useCardCouponList'

const PAGE_SIZE = 10

const buildRecordListParams = (typeKey, dateRange) => ({
    cardType: TYPE_KEY_TO_VALUE[typeKey] ?? CARD_TYPE.ALL,
    status: CARD_STATUS.ALL,
    startAt: dayjs(dateRange?.start).startOf('day').valueOf(),
    endAt: dayjs(dateRange?.end).endOf('day').valueOf(),
})

const extractRecordList = (res) => {
    const data = res?.data
    if (Array.isArray(data)) return data
    if (Array.isArray(data?.list)) return data.list
    return []
}

export const getRecordItemKey = (item) => {
    if (item?.recordId != null) return String(item.recordId)
    if (item?.id != null) return String(item.id)
    return `${item?.acquiredAt ?? ''}|${item?.displayTitle ?? ''}|${item?.sourceName ?? ''}`
}

const appendUniqueRecords = (current, nextItems) => {
    const prev = Array.isArray(current) ? current : []
    if (nextItems.length === 0) return prev

    const existingKeys = new Set(prev.map(getRecordItemKey))
    const uniqueNextItems = nextItems.filter((item) => {
        const key = getRecordItemKey(item)
        if (existingKeys.has(key)) return false
        existingKeys.add(key)
        return true
    })

    return [...prev, ...uniqueNextItems]
}

export default function useCardRecordList({ typeKey = 'all', dateRange } = {}) {
    const [records, setRecords] = useState([])
    const [initialLoading, setInitialLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [loadingMore, setLoadingMore] = useState(false)
    const [hasMore, setHasMore] = useState(true)

    const pageIndexRef = useRef(0)
    const loadingRef = useRef(false)
    const requestIdRef = useRef(0)

    const filterParams = useMemo(
        () => buildRecordListParams(typeKey, dateRange),
        [typeKey, dateRange?.start, dateRange?.end],
    )

    const fetchRecords = useCallback(
        async ({ pageIndex = 0, refresh = false, append = false } = {}) => {
            if (loadingRef.current && append) return

            loadingRef.current = true
            const requestId = requestIdRef.current + 1
            requestIdRef.current = requestId

            if (refresh) {
                setRefreshing(true)
            } else if (append) {
                setLoadingMore(true)
            } else {
                setInitialLoading(true)
            }

            const requestParams = {
                ...filterParams,
                pageIndex,
                pageSize: PAGE_SIZE,
            }

            try {
                console.log('[CardCenterRecord] request params:', requestParams)

                const res = await getCardCouponCenterRecords(requestParams)

                if (requestId !== requestIdRef.current) return

                console.log('[CardCenterRecord] response:', res)

                const list = res?.extra?.code === 0 ? extractRecordList(res) : []

                setRecords((prev) => (append ? appendUniqueRecords(prev, list) : list))
                setHasMore(list.length >= PAGE_SIZE)
                pageIndexRef.current = pageIndex
            } catch (error) {
                if (requestId !== requestIdRef.current) return
                console.error('[CardCenterRecord] request failed:', error)
                if (!append) {
                    setRecords([])
                }
                setHasMore(false)
            } finally {
                if (requestId !== requestIdRef.current) return
                loadingRef.current = false
                setInitialLoading(false)
                setRefreshing(false)
                setLoadingMore(false)
            }
        },
        [filterParams],
    )

    useFocusEffect(
        useCallback(() => {
            fetchRecords({ pageIndex: 0, refresh: false, append: false })
        }, [fetchRecords]),
    )

    const onRefresh = useCallback(() => {
        fetchRecords({ pageIndex: 0, refresh: true, append: false })
    }, [fetchRecords])

    const loadMore = useCallback(() => {
        if (!hasMore || loadingRef.current || refreshing || loadingMore) return
        fetchRecords({
            pageIndex: pageIndexRef.current + 1,
            refresh: false,
            append: true,
        })
    }, [fetchRecords, hasMore, refreshing, loadingMore])

    return {
        records,
        initialLoading,
        refreshing,
        loadingMore,
        hasMore,
        loadMore,
        onRefresh,
    }
}
