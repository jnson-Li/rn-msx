import React, { useCallback, useEffect, useState } from 'react'
import { View, TouchableOpacity, StyleSheet } from 'react-native'
import AppText from '@/components/AppText'
import { getDepositWithdrawRecord } from '@/api/us-trade'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'
import BigNumber from 'bignumber.js'
import { useNavigation } from '@react-navigation/core'
import { jsTheme } from '@/theme/jstheme'
import RechargeNotReceivedBanner from '@/views/accont/components/RechargeNotReceivedBanner'
import { proportStyles } from '@/styles/proportStyles'
import ContractHistoryList from '../contract-history/ContractHistoryList'
import {
    formatDetailValue,
    getRechargeCategoryLabel,
    isEmailRechargeCategory,
} from '@/views/accont/utils/depositWithdrawCategory'

const PAGE_SIZE = 10

function RecordDetailRow({ label, value, useFontForAllLanguages = false, numberOfLines }) {
    return (
        <View className="flex-row items-center" style={proportStyles.gap12}>
            <AppText
                fontFamily="regular"
                className="font-[400] text-[--color-text-subtle]"
                style={[proportStyles.fs14, styles.detailLabel]}
            >
                {label}
            </AppText>
            <View style={styles.detailValueWrap}>
                <AppText
                    fontFamily="medium"
                    className="font-[500] text-[--color-text] text-right"
                    style={[proportStyles.fs14, styles.detailValueText]}
                    useFontForAllLanguages={useFontForAllLanguages}
                    numberOfLines={numberOfLines}
                >
                    {formatDetailValue(value)}
                </AppText>
            </View>
        </View>
    )
}

const formatFeeDisplay = (rate, fixFee) => {
    const hasFixFee = fixFee != null && !new BigNumber(String(fixFee)).isZero()
    const formatRate = (value) =>
        formatNumberWithCommasFixed2(new BigNumber(String(value)).times(100).toString(), '0.00')

    if (hasFixFee) {
        const parts = []
        if (rate != null) {
            parts.push(`${formatRate(rate)}%`)
        }
        parts.push(`${formatNumberWithCommasFixed2(fixFee, '0.00')} USDT`)
        return parts.join(' + ')
    }

    if (rate != null) {
        return `${formatRate(rate)}%`
    }

    return ''
}

const calcFee = (fee, fixFee) =>
    new BigNumber(String(fee)).plus(new BigNumber(String(fixFee || 0))).toString()

export default function AssetBillDepositTab() {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const { theme, priceColorConfig } = useSelector((state) => state.user)
    const [data, setData] = useState([])
    const [refreshing, setRefreshing] = useState(true)
    const [loadingMore, setLoadingMore] = useState(false)
    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(true)

    const fetchData = useCallback(async (pageIndex, isRefresh = false) => {
        if (isRefresh) setRefreshing(true)
        else setLoadingMore(true)
        try {
            const res = await getDepositWithdrawRecord({ type: 2, pageIndex, pageSize: PAGE_SIZE })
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
                color: theme === 'dark' ? '#FEAE2B' : '#F6A623',
                text: t('processing'),
            }

            return (
                <TouchableOpacity
                    className="bg-[--color-background] flex flex-col"
                    style={[proportStyles.mb20, proportStyles.br8, proportStyles.gap8]}
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('TransactionDetail', { type: 2, ...item })}
                >
                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="regular"
                            className="font-[400] text-[--color-text]"
                            style={proportStyles.fs16}
                            useFontForAllLanguages
                        >
                            {item.coin}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="font-[500]"
                            style={[
                                proportStyles.fs16,
                                { color: priceColorConfig?.upColor || '#00C805' },
                            ]}
                            useFontForAllLanguages
                        >
                            +{formatNumberWithCommasFixed2(item.amount, '0.00', 8, true)}
                        </AppText>
                    </View>

                    {isEmailRechargeCategory(item.category) ? (
                        <>
                            <RecordDetailRow
                                label={t('recharge_payment_email')}
                                value={item.from_email ?? item.fromEmail}
                                useFontForAllLanguages
                            />
                            <RecordDetailRow
                                label={t('commonall_enterfield_title_type')}
                                value={getRechargeCategoryLabel(item.category, t)}
                            />
                            <RecordDetailRow label={t('recharge_remark')} value={item.memo} />
                        </>
                    ) : (
                        <>
                            <RecordDetailRow
                                label={t('xcard_recharge_rate')}
                                value={formatFeeDisplay(item.feeRate, item.fixFee)}
                                useFontForAllLanguages
                            />
                            <RecordDetailRow
                                label={t('xcard_actual_fee')}
                                value={formatNumberWithCommasFixed2(item.fee, '0.00', 8, true)}
                                useFontForAllLanguages
                            />
                            <RecordDetailRow
                                label={t('commonall_enterfield_title_type')}
                                value={getRechargeCategoryLabel(item.category, t)}
                            />
                        </>
                    )}

                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="regular"
                            className="font-[400] text-[--color-text-subtle]"
                            style={proportStyles.fs14}
                        >
                            {t('commonall_text_title_time')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="font-[500] text-[--color-text]"
                            style={proportStyles.fs14}
                            useFontForAllLanguages
                        >
                            {dayjs(item.timestamp).format('YYYY-MM-DD HH:mm')}
                        </AppText>
                    </View>

                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="regular"
                            className="font-[400] text-[--color-text-subtle]"
                            style={proportStyles.fs14}
                        >
                            {t('account_asset_status')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={[proportStyles.fs14, { color: status.color }]}
                            className="font-[500]"
                            useFontForAllLanguages
                        >
                            {status.text}
                        </AppText>
                    </View>

                    <View
                        style={[
                            styles.divider,
                            { backgroundColor: jsTheme[theme].colorBorderLine },
                        ]}
                    />
                </TouchableOpacity>
            )
        },
        [theme, t, navigation],
    )

    const keyExtractor = useCallback((_, index) => `deposit-${index}`, [])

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
            listHeaderComponent={
                <RechargeNotReceivedBanner onRefresh={onRefresh} refreshing={refreshing} />
            }
            ItemSeparatorComponent={null}
            contentContainerStyle={{ ...proportStyles.ph20, ...proportStyles.pb16, flexGrow: 1 }}
        />
    )
}

const styles = StyleSheet.create({
    divider: {
        height: StyleSheet.hairlineWidth,
        ...proportStyles.mt16,
    },
    detailLabel: {
        width: '32%',
        flexShrink: 0,
    },
    detailValueWrap: {
        flex: 1,
        minWidth: 0,
    },
    detailValueText: {
        flexShrink: 1,
    },
})
