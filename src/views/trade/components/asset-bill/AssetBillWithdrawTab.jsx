import React, { useCallback, useEffect, useState } from 'react'
import { View, TouchableOpacity } from 'react-native'
import AppText from '@/components/AppText'
import { getDepositWithdrawRecord } from '@/api/us-trade'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { truncateDecimalTrimZero, formatNumberWithCommasFixed2 } from '@/utils/utils'
import { useSelector } from 'react-redux'
import { useNavigation } from '@react-navigation/core'
import { jsTheme } from '@/theme/jstheme'
import { proportStyles } from '@/styles/proportStyles'
import ContractHistoryList from '../contract-history/ContractHistoryList'

const PAGE_SIZE = 10

export default function AssetBillWithdrawTab() {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const { theme } = useSelector((state) => state.user)
    const [data, setData] = useState([])
    const [refreshing, setRefreshing] = useState(true)
    const [loadingMore, setLoadingMore] = useState(false)
    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(true)

    const fetchData = useCallback(async (pageIndex, isRefresh = false) => {
        if (isRefresh) setRefreshing(true)
        else setLoadingMore(true)
        try {
            const res = await getDepositWithdrawRecord({ type: 1, pageIndex, pageSize: PAGE_SIZE })
            const newList = res.data.list || []
            const total = res.data.count || res.data.total || 0
            setHasMore(total > 0 ? pageIndex * PAGE_SIZE < total : newList.length === PAGE_SIZE)
            setData((prev) => (isRefresh ? newList : [...prev, ...newList]))
        } finally {
            if (isRefresh) setRefreshing(false)
            else setLoadingMore(false)
        }
    }, [])

    useEffect(() => {
        fetchData(1, true)
    }, [fetchData])

    const onRefresh = useCallback(() => {
        setPage(1)
        fetchData(1, true)
    }, [fetchData])

    const onEndReached = useCallback(() => {
        if (refreshing || loadingMore || !hasMore) return
        const next = page + 1
        setPage(next)
        fetchData(next, false)
    }, [refreshing, loadingMore, hasMore, page, fetchData])

    const renderItem = useCallback(
        ({ item }) => {
            const colors = jsTheme[theme]
            const STATUS_MAP = {
                1: { color: colors.colorTextSubtle, text: t('swaptrade_order_status_succeed') },
                2: { color: colors.colorTextError, text: t('okd_upload_list_failed') },
            }
            const status = STATUS_MAP[item.status] ?? {
                color: colors.colorTextSubtle,
                text: t('processing') + `(${t('stonks_estimated_1_15_minutes')})`,
            }
            return (
                <TouchableOpacity
                    className="bg-[--color-background] flex flex-col"
                    style={[
                        proportStyles.br8,
                        proportStyles.gap8,
                        proportStyles.pt24,
                        proportStyles.pb16,
                    ]}
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('TransactionDetail', { type: 1, ...item })}
                >
                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="medium"
                            className="font-[500] text-[--color-text]"
                            style={proportStyles.fs16}
                            useFontForAllLanguages
                        >
                            {item.coin}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="font-[500]"
                            style={[proportStyles.fs16, { color: '#FF5000' }]}
                            useFontForAllLanguages
                        >
                            -{formatNumberWithCommasFixed2(item.amount, '0.00', 2)}
                        </AppText>
                    </View>

                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="regular"
                            className="font-[400] text-[--color-text-subtle]"
                            style={proportStyles.fs12}
                            useFontForAllLanguages
                        >
                            {dayjs(item.timestamp).format('YYYY-MM-DD HH:mm')}
                        </AppText>
                        <AppText
                            fontFamily="regular"
                            style={[proportStyles.fs12, { color: status.color }]}
                            className="font-[400]"
                        >
                            {status.text}
                        </AppText>
                    </View>
                </TouchableOpacity>
            )
        },
        [theme, t, navigation],
    )

    const keyExtractor = useCallback((_, index) => `withdraw-${index}`, [])

    return (
        <ContractHistoryList
            data={data}
            loading={refreshing}
            loadingMore={loadingMore}
            onRefresh={onRefresh}
            onEndReached={onEndReached}
            emptyText={t('common_no_related_data')}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
        />
    )
}
