import { useCallback, useEffect, useRef, useState } from 'react'
import dayjs from 'dayjs'
import { getAgentTeamList, getInvitationDetails } from '@/api/invite'
import { useLoadMore } from '@/hooks/useLoadMore'
import { formatDecimalTrim } from '@/utils/utils'

const PAGE_SIZE = 20
const WALLET_ADDRESS = ''
const DEFAULT_SORT_KEY = 'time_desc'

const resolvePageIndex = (...values) => {
    for (const value of values) {
        const num = Number(value)
        if (Number.isFinite(num) && num >= 1) return num
    }
    return 1
}

const SORT_KEY_MAP = {
    time_desc: { sort_field: 'register_time', sort_order: 'desc' },
    time_asc: { sort_field: 'register_time', sort_order: 'asc' },
    earnings_desc: { sort_field: 'total_rebate', sort_order: 'desc' },
    earnings_asc: { sort_field: 'total_rebate', sort_order: 'asc' },
}

const RELATION_TYPE_LABEL_KEYS = {
    direct: 'invite_commission_type_direct',
    indirect: 'invite_commission_type_indirect',
}

const displayCount = (value) => {
    if (value === null || value === undefined || value === '') return '0'
    return String(value)
}

const resolveSortParams = (sortKey) => SORT_KEY_MAP[sortKey] ?? SORT_KEY_MAP[DEFAULT_SORT_KEY]

const formatRebateAmount = (value) => {
    const formatted = formatDecimalTrim(value, 2, '--')
    return formatted === '--' ? '--' : `+${formatted} USDT`
}

export const getInvitationRecordItemKey = (item) => {
    const source = item?.raw ?? item
    const id = source?.uid ?? source?.user_id
    if (id != null && source?.register_time != null) {
        return `${id}|${source.register_time}|${source?.rebate_amount ?? ''}|${source?.wallet_address ?? source?.relation_type ?? ''}`
    }
    return `${id ?? ''}|${source?.register_time ?? ''}|${source?.invitee_address ?? source?.address ?? ''}|${source?.rebate_amount ?? ''}`
}

const formatRegisterDate = (value) => {
    const num = Number(value)
    if (!value || Number.isNaN(num) || num <= 0) return '--'
    const ms = num < 1e12 ? num * 1000 : num
    const parsed = dayjs(ms)
    return parsed.isValid() ? parsed.format('YYYY/MM/DD') : '--'
}

const formatPersonalRecordItem = (item) => ({
    id: getInvitationRecordItemKey(item),
    uid: String(item.uid ?? item.user_id ?? '--'),
    date: formatRegisterDate(item.register_time),
    amount: formatRebateAmount(item.rebate_amount),
    remarkLabelKey: 'invite_commission_fee_rebate',
    raw: item,
})

const formatAgentRecordItem = (item) => ({
    id: getInvitationRecordItemKey(item),
    uid: String(item.uid ?? '--'),
    date: formatRegisterDate(item.register_time),
    amount: formatRebateAmount(item.rebate_amount),
    remarkLabelKey:
        RELATION_TYPE_LABEL_KEYS[item.relation_type] ?? 'invite_commission_fee_rebate',
    raw: item,
})

export const getRecordItemKey = (item) => item?.id ?? getInvitationRecordItemKey(item)

const getAgentHasMore = (res, formatted, paginationParams) => {
    const total = Number(res?.data?.total)
    if (Number.isFinite(total) && total >= 0) {
        return paginationParams.PageIndex * paginationParams.PageSize < total
    }
    return formatted.length >= paginationParams.PageSize
}

export default function useInvitationRecords({
    isAgentUser = false,
    sortKey = DEFAULT_SORT_KEY,
} = {}) {
    const isAgentUserRef = useRef(isAgentUser)
    const skipSortEffectRef = useRef(true)
    const [directInviteCount, setDirectInviteCount] = useState('0')
    const [indirectInviteCount, setIndirectInviteCount] = useState('0')

    const updateAgentTeamStats = useCallback((res, pageIndex) => {
        if (pageIndex !== 1) return
        const payload = res?.data
        if (!payload) {
            setDirectInviteCount('0')
            setIndirectInviteCount('0')
            return
        }
        setDirectInviteCount(displayCount(payload.total_direct_count))
        setIndirectInviteCount(displayCount(payload.total_indirect_count))
    }, [])

    const fetchList = useCallback(
        async (params) => {
            const { PageIndex, PageSize, pageSize, sort_field, sort_order } = params
            const currentPageIndex = resolvePageIndex(PageIndex)

            const sortParams = resolveSortParams(sortKey)
            const requestBody = {
                pageIndex: currentPageIndex,
                pageSize: PageSize ?? pageSize ?? PAGE_SIZE,
                sort_field: sort_field ?? sortParams.sort_field,
                sort_order: sort_order ?? sortParams.sort_order,
            }

            if (isAgentUser) {
                requestBody.wallet_address = WALLET_ADDRESS
            }

            const res = isAgentUser
                ? await getAgentTeamList(requestBody)
                : await getInvitationDetails(requestBody)

            if (res?.extra?.code !== 0) {
                if (isAgentUser && currentPageIndex === 1) {
                    setDirectInviteCount('0')
                    setIndirectInviteCount('0')
                }
                return { data: { list: [], total: 0 } }
            }

            if (isAgentUser) {
                updateAgentTeamStats(res, currentPageIndex)
            }

            const payload = res?.data ?? {}
            return {
                ...res,
                data: {
                    list: Array.isArray(payload.list) ? payload.list : [],
                    total: Number(payload.count) || 0,
                },
            }
        },
        [isAgentUser, sortKey, updateAgentTeamStats],
    )

    const formatter = useCallback(
        (res) => {
            const list = res?.data?.list
            if (!Array.isArray(list)) return []
            return isAgentUser
                ? list.map(formatAgentRecordItem)
                : list.map(formatPersonalRecordItem)
        },
        [isAgentUser],
    )

    const getHasMore = useCallback(
        (res, formatted, paginationParams) =>
            getAgentHasMore(res, formatted, paginationParams),
        [],
    )

    const initialSortParams = resolveSortParams(sortKey)

    const { data, loadMore, refreshing, onRefresh, loadingMore, hasMore, reset, updateParams } =
        useLoadMore(fetchList, {
            initialPageIndex: 1,
            initialPageSize: PAGE_SIZE,
            formatter,
            getItemKey: getRecordItemKey,
            getHasMore,
            immediate: true,
            initialParams: {
                ...(isAgentUser ? { wallet_address: WALLET_ADDRESS } : {}),
                sort_field: initialSortParams.sort_field,
                sort_order: initialSortParams.sort_order,
            },
        })

    useEffect(() => {
        if (skipSortEffectRef.current) {
            skipSortEffectRef.current = false
            return
        }
        const sortParams = resolveSortParams(sortKey)
        updateParams(sortParams)
    }, [sortKey, updateParams])

    useEffect(() => {
        if (isAgentUserRef.current === isAgentUser) return
        isAgentUserRef.current = isAgentUser
        setDirectInviteCount('0')
        setIndirectInviteCount('0')
        skipSortEffectRef.current = true
        const sortParams = resolveSortParams(sortKey)
        reset({
            ...(isAgentUser ? { wallet_address: WALLET_ADDRESS } : {}),
            sort_field: sortParams.sort_field,
            sort_order: sortParams.sort_order,
        })
    }, [isAgentUser, reset, sortKey])

    const initialLoading = refreshing && data.length === 0

    return {
        records: data,
        directInviteCount,
        indirectInviteCount,
        initialLoading,
        refreshing,
        loadingMore,
        hasMore,
        loadMore,
        onRefresh,
    }
}
