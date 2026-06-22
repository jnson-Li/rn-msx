import { useCallback, useEffect, useRef, useState } from 'react'
import dayjs from 'dayjs'
import { useSelector } from 'react-redux'
import { getAgentCommissionRebate, getCommissionRebate } from '@/api/invite'
import { useLoadMore } from '@/hooks/useLoadMore'
import { formatDecimalTrim, formatNumberWithCommasFixed2 } from '@/utils/utils'

const PAGE_SIZE = 20
const WALLET_ADDRESS = ''
const DATE_FORMAT = 'YYYY-MM-DD'

const resolvePageIndex = (...values) => {
    for (const value of values) {
        const num = Number(value)
        if (Number.isFinite(num) && num >= 1) return num
    }
    return 1
}

const formatDateParam = (date) => (date ? dayjs(date).format(DATE_FORMAT) : '')

export const getCommissionRebateItemKey = (item) => {
    const source = item?.raw ?? item
    if (source?.uid != null && source?.rebate_date != null) {
        return `${source.uid}|${source.rebate_date}|${source.rebate_amount ?? ''}|${source.wallet_address ?? ''}`
    }
    return `${source?.uid ?? ''}|${source?.rebate_date ?? ''}|${source?.rebate_amount ?? ''}|${source?.wallet_address ?? ''}`
}

const formatRebateDate = (value) => {
    if (!value) return '--'
    const parsed = dayjs(value)
    return parsed.isValid() ? parsed.format('YYYY/MM/DD') : String(value)
}

const formatRebateAmount = (value) => {
    const formatted = formatDecimalTrim(value, 2, '--')
    return formatted === '--' ? '--' : `+${formatted} USDT`
}

const formatPeriodTotalRebate = (value) => formatNumberWithCommasFixed2(value, '0', 2)

const resolveCommissionType = (item) => {
    const type = item?.rebate_type ?? item?.type ?? item?.commission_type
    if (type === 'direct' || type === 'indirect') return type
    return null
}

const formatRecordItem = (item, isAgentUser) => ({
    id: getCommissionRebateItemKey(item),
    uid: String(item.uid ?? '--'),
    date: formatRebateDate(item.rebate_date),
    amount: formatRebateAmount(item.rebate_amount),
    type: isAgentUser ? resolveCommissionType(item) : null,
    raw: item,
})

export const getRecordItemKey = (item) => item?.id ?? getCommissionRebateItemKey(item)

const extractAgentPayload = (res) => {
    const data = res?.data
    if (Array.isArray(data)) return data[0] ?? null
    return data ?? null
}

const normalizeAgentResponse = (res) => {
    const payload = extractAgentPayload(res)
    if (!payload) {
        return { data: { list: [], total: 0, period_total_rebate: null } }
    }
    return {
        ...res,
        data: {
            list: Array.isArray(payload.list) ? payload.list : [],
            total: Number(payload.count) || 0,
            period_total_rebate: payload.period_total_rebate,
        },
    }
}

const getPersonalHasMore = (res, formatted, paginationParams) => {
    const total = Number(res?.data?.total)
    if (Number.isFinite(total) && total >= 0) {
        return paginationParams.PageIndex * paginationParams.PageSize < total
    }
    return formatted.length >= paginationParams.PageSize
}

const getAgentHasMore = (res, formatted, paginationParams) => {
    const total = Number(res?.data?.total)
    if (Number.isFinite(total) && total >= 0) {
        return paginationParams.PageIndex * paginationParams.PageSize < total
    }
    return formatted.length >= paginationParams.PageSize
}

export default function useCommissionRebateRecords({
    isAgentUser = false,
    startDate,
    endDate,
} = {}) {
    const userInfo = useSelector((state) => state.user.userInfo)
    const uid = userInfo?.id != null ? String(userInfo.id) : ''
    const isAgentUserRef = useRef(isAgentUser)
    const skipDateEffectRef = useRef(true)
    const [periodTotalRebate, setPeriodTotalRebate] = useState('0')

    const updateAgentSummary = useCallback((res, pageIndex) => {
        if (!isAgentUser || pageIndex !== 1) return
        const payload = extractAgentPayload(res)
        setPeriodTotalRebate(formatPeriodTotalRebate(payload?.period_total_rebate))
    }, [isAgentUser])

    const fetchList = useCallback(
        async (params) => {
            const { PageIndex, PageSize, pageSize, start_date, end_date } = params
            const currentPageIndex = resolvePageIndex(PageIndex)

            if (!isAgentUser && !uid) {
                return { data: { list: [], total: 0 } }
            }

            const requestBody = {
                wallet_address: WALLET_ADDRESS,
                start_date: start_date ?? '',
                end_date: end_date ?? '',
            }

            if (!isAgentUser) {
                requestBody.uid = uid
            }

            let res
            if (isAgentUser) {
                res = await getAgentCommissionRebate({
                    ...requestBody,
                    pageIndex: currentPageIndex,
                    pageSize: PageSize ?? pageSize ?? PAGE_SIZE,
                })
            } else {
                res = await getCommissionRebate({
                    ...requestBody,
                    page: currentPageIndex,
                    page_size: PageSize ?? pageSize ?? PAGE_SIZE,
                })
            }

            if (res?.extra?.code !== 0) {
                if (isAgentUser && currentPageIndex === 1) {
                    setPeriodTotalRebate('0')
                }
                return { data: { list: [], total: 0 } }
            }

            if (isAgentUser) {
                updateAgentSummary(res, currentPageIndex)
                return normalizeAgentResponse(res)
            }

            return res
        },
        [isAgentUser, uid, updateAgentSummary],
    )

    const formatter = useCallback(
        (res) => {
            const list = res?.data?.list
            if (!Array.isArray(list)) return []
            return list.map((item) => formatRecordItem(item, isAgentUser))
        },
        [isAgentUser],
    )

    const getHasMore = useCallback(
        (res, formatted, paginationParams) =>
            isAgentUser
                ? getAgentHasMore(res, formatted, paginationParams)
                : getPersonalHasMore(res, formatted, paginationParams),
        [isAgentUser],
    )

    const { data, loadMore, refreshing, onRefresh, loadingMore, hasMore, reset, updateParams } =
        useLoadMore(fetchList, {
            initialPageIndex: 1,
            initialPageSize: PAGE_SIZE,
            formatter,
            getItemKey: getRecordItemKey,
            getHasMore,
            immediate: isAgentUser ? true : !!uid,
            initialParams: {
                start_date: formatDateParam(startDate),
                end_date: formatDateParam(endDate),
            },
        })

    useEffect(() => {
        if (!isAgentUser && !uid) return
        if (skipDateEffectRef.current) {
            skipDateEffectRef.current = false
            return
        }
        updateParams({
            start_date: formatDateParam(startDate),
            end_date: formatDateParam(endDate),
        })
    }, [isAgentUser, uid, startDate, endDate, updateParams])

    useEffect(() => {
        if (isAgentUserRef.current === isAgentUser) return
        isAgentUserRef.current = isAgentUser
        setPeriodTotalRebate('0')
        reset({
            start_date: formatDateParam(startDate),
            end_date: formatDateParam(endDate),
        })
    }, [isAgentUser, reset, startDate, endDate])

    const initialLoading = refreshing && data.length === 0

    return {
        records: data,
        periodTotalRebate,
        initialLoading,
        refreshing,
        loadingMore,
        hasMore,
        loadMore,
        onRefresh,
    }
}
