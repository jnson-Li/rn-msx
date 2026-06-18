import { useCallback, useEffect, useRef } from 'react'
import dayjs from 'dayjs'
import { getInvitationRecords, getInvitePersonList } from '@/api/invite'
import { useLoadMore } from '@/hooks/useLoadMore'
import { formatDecimalTrim } from '@/utils/utils'

const PAGE_SIZE = 20
const WALLET_ADDRESS = ''

const extractAgentInvitationRecords = (res) => {
    const list = res?.data?.list
    if (!Array.isArray(list)) return []
    return list
}

const extractPersonalInvitationRecords = (res) => {
    const list = res?.data?.invitee_list
    if (!Array.isArray(list)) return []
    return list
}

const formatRebateAmount = (value) => {
    const formatted = formatDecimalTrim(value, 2, '--')
    return formatted === '--' ? '--' : `+${formatted} USDT`
}

export const getInvitationRecordItemKey = (item) => {
    const source = item?.raw ?? item
    if (source?.user_id != null && source?.register_time != null) {
        return `${source.user_id}|${source.register_time}`
    }
    return `${source?.user_id ?? ''}|${source?.register_time ?? ''}|${source?.invitee_address ?? source?.address ?? ''}|${source?.rebate_amount ?? ''}`
}

const formatRegisterDate = (value) => {
    const num = Number(value)
    if (!value || Number.isNaN(num) || num <= 0) return '--'
    const ms = num < 1e12 ? num * 1000 : num
    const parsed = dayjs(ms)
    return parsed.isValid() ? parsed.format('YYYY/MM/DD') : '--'
}

const formatRecordItem = (item) => ({
    id: getInvitationRecordItemKey(item),
    uid: String(item.user_id ?? '--'),
    date: formatRegisterDate(item.register_time),
    amount: formatRebateAmount(item.rebate_amount),
    remarkLabelKey: 'invite_commission_fee_rebate',
    raw: item,
})

export const getRecordItemKey = (item) => item?.id ?? getInvitationRecordItemKey(item)

const resolveHasMore = (isAgentUser) => (res, formatted, paginationParams) => {
    if (!isAgentUser) {
        const totalPages = Number(res?.data?.total_pages)
        if (Number.isFinite(totalPages) && totalPages > 0) {
            return paginationParams.PageIndex < totalPages
        }
    }
    return formatted.length >= paginationParams.PageSize
}

export default function useInvitationRecords({ isAgentUser = false } = {}) {
    const isAgentUserRef = useRef(isAgentUser)

    const fetchList = useCallback(
        async (params) => {
            const { PageIndex, PageSize, pageIndex, pageSize, ...rest } = params
            const requestParams = {
                ...rest,
                page: PageIndex ?? pageIndex ?? 1,
                page_size: PageSize ?? pageSize ?? PAGE_SIZE,
            }

            if (isAgentUser) {
                requestParams.wallet_address = WALLET_ADDRESS
            }

            const res = isAgentUser
                ? await getInvitationRecords(requestParams)
                : await getInvitePersonList(requestParams)

            if (res?.extra?.code !== 0) {
                return isAgentUser ? { data: { list: [] } } : { data: { invitee_list: [] } }
            }
            return res
        },
        [isAgentUser],
    )

    const formatter = useCallback(
        (res) => {
            const list = isAgentUser
                ? extractAgentInvitationRecords(res)
                : extractPersonalInvitationRecords(res)
            return list.map(formatRecordItem)
        },
        [isAgentUser],
    )

    const getHasMore = useCallback(resolveHasMore(isAgentUser), [isAgentUser])

    const { data, loadMore, refreshing, onRefresh, loadingMore, hasMore, reset } = useLoadMore(
        fetchList,
        {
            initialPageSize: PAGE_SIZE,
            formatter,
            getItemKey: getRecordItemKey,
            getHasMore,
            immediate: true,
            initialParams: isAgentUser ? { wallet_address: WALLET_ADDRESS } : {},
        },
    )

    useEffect(() => {
        if (isAgentUserRef.current === isAgentUser) return
        isAgentUserRef.current = isAgentUser
        reset()
    }, [isAgentUser, reset])

    const initialLoading = refreshing && data.length === 0

    return {
        records: data,
        initialLoading,
        refreshing,
        loadingMore,
        hasMore,
        loadMore,
        onRefresh,
    }
}
