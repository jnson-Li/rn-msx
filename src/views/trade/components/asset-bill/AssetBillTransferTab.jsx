import React, { useCallback, useEffect, useState } from 'react'
import { View, TouchableOpacity } from 'react-native'
import AppText from '@/components/AppText'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { getTransferRecord } from '@/api/xcard.js'
import { useNavigation } from '@react-navigation/core'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'
import { proportStyles } from '@/styles/proportStyles'
import ContractHistoryList from '../contract-history/ContractHistoryList'

const PAGE_SIZE = 15

export default function AssetBillTransferTab() {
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
            const res = await getTransferRecord({ PageIndex: pageIndex, PageSize: PAGE_SIZE })
            const newList = res.data.list || []
            const total = res.data.count || res.data.total || 0
            setHasMore(total > 0 ? pageIndex * PAGE_SIZE < total : newList.length === PAGE_SIZE)
            setData((prev) => (isRefresh ? newList : [...prev, ...newList]))
        } catch (err) {
            console.log('获取划转记录失败', err)
            setHasMore(false)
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
            const ACCT_MAP = {
                3: t('xcard_funding'),
                1: t('account_asset_trading'),
                5: t('account_asset_xcard'),
                14: t('account_asset_third_party_app'),
                15: t('account_asset_third_party_app'),
            }
            const STATE_MAP = {
                1: t('stonks_in_progress'),
                2: t('swaptrade_order_status_succeed'),
            }
            const from = ACCT_MAP[item.fromAcctType || item.category] ?? ''
            const to = ACCT_MAP[item.toAcctType || item.category] ?? ''
            const stateText =
                item.status in STATE_MAP ? STATE_MAP[item.status] : t('okd_upload_list_failed')

            return (
                <TouchableOpacity
                    activeOpacity={0.8}
                    className="bg-[--color-background] flex flex-col"
                    style={[proportStyles.mb20, proportStyles.br8, proportStyles.gap8]}
                    onPress={() => navigation.navigate('TransferState', item)}
                >
                    <View className="flex-row justify-between">
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <AppText
                                fontFamily="medium"
                                className="font-[500] text-[--color-text]"
                                style={proportStyles.fs14}
                            >
                                {from}
                            </AppText>
                            <AppText
                                fontFamily="medium"
                                useFontForAllLanguages
                                className="font-[500] text-[--color-text]"
                                style={proportStyles.fs14}
                            >
                                {' -> '}
                            </AppText>
                            <AppText
                                fontFamily="medium"
                                className="font-[500] text-[--color-text]"
                                style={proportStyles.fs14}
                            >
                                {to}
                            </AppText>
                        </View>
                        <AppText
                            fontFamily="medium"
                            className="font-[500] text-[--color-text]"
                            style={proportStyles.fs14}
                            useFontForAllLanguages
                        >
                            {item.toAmt + ' USDT'}
                        </AppText>
                    </View>
                    <View className="flex-row justify-between">
                        <AppText
                            fontFamily="medium"
                            className="font-[400] text-[--color-text-weak]"
                            style={proportStyles.fs12}
                            useFontForAllLanguages
                        >
                            {dayjs(item.applyTime).format('YYYY/MM/DD HH:mm:ss')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="font-[400] text-[--color-text]"
                            style={proportStyles.fs12}
                        >
                            {stateText}
                        </AppText>
                    </View>
                    <View
                        style={{
                            ...proportStyles.h1,
                            backgroundColor: jsTheme[theme].colorBorderLine,
                            ...proportStyles.mt12,
                        }}
                    />
                </TouchableOpacity>
            )
        },
        [t, navigation, theme],
    )

    const keyExtractor = useCallback((_, index) => `transfer-${index}`, [])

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
            ItemSeparatorComponent={null}
        />
    )
}
