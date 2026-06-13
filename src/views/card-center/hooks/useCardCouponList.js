import { useCallback, useEffect, useMemo, useRef } from 'react'
import { getCardCouponCenterList } from '@/api/card'
import { useLoadMore } from '@/hooks/useLoadMore'

export const CARD_TYPE = {
    ALL: 0,
    SPOT_FEE: 1,
    CONTRACT_FEE: 2,
    CONTRACT_TRIAL: 3,
}

export const CARD_STATUS = {
    ALL: 0,
    PENDING: 1,
    TO_ACTIVATE: 2,
    USABLE: 3,
    EXPIRED: 4,
    DISTRIBUTE_FAILED: 6,
}

export const TYPE_OPTION_DEFS = [
    { key: 'all', labelKey: 'card_center_type_all' },
    { key: 'spot_fee', labelKey: 'card_center_type_spot_fee' },
    { key: 'contract_fee', labelKey: 'card_center_type_contract_fee' },
    { key: 'contract_trial', labelKey: 'card_center_type_contract_trial' },
]

export const TYPE_KEY_TO_VALUE = {
    all: CARD_TYPE.ALL,
    spot_fee: CARD_TYPE.SPOT_FEE,
    contract_fee: CARD_TYPE.CONTRACT_FEE,
    contract_trial: CARD_TYPE.CONTRACT_TRIAL,
}

const STATUS_KEY_TO_VALUE = {
    all: CARD_STATUS.ALL,
    to_activate: CARD_STATUS.TO_ACTIVATE,
    activated: CARD_STATUS.USABLE,
    expired: CARD_STATUS.EXPIRED,
}

const buildCardCouponListParams = (typeKey, statusKey) => ({
    cardType: TYPE_KEY_TO_VALUE[typeKey] ?? CARD_TYPE.ALL,
    status: STATUS_KEY_TO_VALUE[statusKey] ?? CARD_STATUS.ALL,
})

const extractCardCouponList = (res) => {
    const data = res?.data
    if (Array.isArray(data)) return data
    if (Array.isArray(data?.list)) return data.list
    return []
}

export default function useCardCouponList({ typeKey = 'all', statusKey = 'all' } = {}) {
    const filterParams = useMemo(
        () => buildCardCouponListParams(typeKey, statusKey),
        [typeKey, statusKey],
    )
    const prevFilterKeyRef = useRef(`${typeKey}|${statusKey}`)

    const fetchList = useCallback(async (params) => {
        const { PageIndex, PageSize, pageIndex, pageSize, ...rest } = params
        const requestParams = {
            ...rest,
            pageIndex: (PageIndex ?? pageIndex ?? 1) - 1,
            pageSize: PageSize ?? pageSize ?? 10,
        }

        const res = await getCardCouponCenterList(requestParams)

        if (res?.extra?.code !== 0) {
            return { data: { list: [] } }
        }
        return res
    }, [])

    const { data, loadMore, refreshing, onRefresh, loadingMore, hasMore, updateParams } =
        useLoadMore(fetchList, {
            initialPageSize: 10,
            formatter: (res) => extractCardCouponList(res),
            getItemKey: (item) => item.rewardId,
            immediate: true,
            initialParams: filterParams,
        })

    useEffect(() => {
        const nextFilterKey = `${typeKey}|${statusKey}`
        if (prevFilterKeyRef.current === nextFilterKey) return

        prevFilterKeyRef.current = nextFilterKey
        updateParams(filterParams)
    }, [typeKey, statusKey, filterParams, updateParams])

    const initialLoading = refreshing && data.length === 0

    return {
        coupons: data,
        initialLoading,
        refreshing,
        loadingMore,
        hasMore,
        loadMore,
        onRefresh,
    }
}
