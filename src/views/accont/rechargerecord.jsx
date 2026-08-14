import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
    View,
    Pressable,
    FlatList,
    ActivityIndicator,
    StyleSheet,
    RefreshControl,
} from 'react-native'
import AppText from '@/components/AppText'
import { getDepositWithdrawRecord } from '@/api/us-trade'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'
import BigNumber from 'bignumber.js'
import { useNavigation, useRoute } from '@react-navigation/core'
import { jsTheme } from '@/theme/jstheme'
import RechargeNotReceivedBanner from './components/RechargeNotReceivedBanner'
import InternalTransferRecordList from './components/InternalTransferRecordList'
import { proportStyles } from '@/styles/proportStyles'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import TradeOrdersListSkeleton from '@/views/trade/components/TradeOrdersListSkeleton'
import {
    formatDetailValue,
    getRechargeCategoryLabel,
    isEmailRechargeCategory,
} from '@/views/accont/utils/depositWithdrawCategory'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const ps = (n) => proportionalScale(n)
const pv = (n) => proportionalVerticalScale(n)
const pf = (n) => proportionalFontScale(n)

const TAB_RECHARGE = 0
const TAB_INTERNAL = 1

function RecordDetailRow({ label, value, useFontForAllLanguages = false, numberOfLines }) {
    return (
        <View className="flex-row items-start" style={proportStyles.gap12}>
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

export default function RechargeRecord() {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const route = useRoute()
    const { theme, priceColorConfig } = useSelector((state) => state.user)
    const colors = jsTheme[theme]

    const initialTab = route.params?.tab === 'internal' ? TAB_INTERNAL : TAB_RECHARGE
    const [activeTab, setActiveTab] = useState(initialTab)
    const [recodeList, setRecodeList] = useState([])
    const [refreshing, setRefreshing] = useState(true)
    const [loadingMore, setLoadingMore] = useState(false)
    const [hasMore, setHasMore] = useState(true)
    const [recodeListPageData, setRecodeListPageData] = useState({
        pageIndex: 1,
        pageSize: 10,
        total: 0,
    })

    const tabs = useMemo(
        () => [t('account_asset_recharge'), t('account_asset_internal_transfer')],
        [t],
    )

    const getRecodeList = useCallback((pageIndex, pageSize, isRefresh = false) => {
        if (isRefresh) setRefreshing(true)
        else setLoadingMore(true)

        // 获取用户的充币和提币记录 1 提现 2 充值
        getDepositWithdrawRecord({
            type: 2,
            pageIndex,
            pageSize,
        })
            .then((res) => {
                const newList = res.data.list || []
                const total = res.data.count || res.data.total || 0

                if (total > 0) {
                    setHasMore(pageIndex * pageSize < total)
                } else {
                    setHasMore(newList.length === pageSize && newList.length > 0)
                }

                if (pageIndex === 1) {
                    setRecodeList(newList)
                } else {
                    setRecodeList((prevList) => [...prevList, ...newList])
                }
            })
            .finally(() => {
                if (isRefresh) setRefreshing(false)
                else setLoadingMore(false)
            })
    }, [])

    useEffect(() => {
        getRecodeList(1, recodeListPageData.pageSize, true)
    }, [getRecodeList])

    const handleRefresh = useCallback(() => {
        setRecodeListPageData((prev) => ({ ...prev, pageIndex: 1 }))
        setHasMore(true)
        getRecodeList(1, recodeListPageData.pageSize, true)
    }, [getRecodeList, recodeListPageData.pageSize])

    const handleLoadMore = () => {
        if (refreshing || loadingMore || !hasMore) return

        const nextPageIndex = recodeListPageData.pageIndex + 1
        getRecodeList(nextPageIndex, recodeListPageData.pageSize, false)
        setRecodeListPageData((prev) => ({
            ...prev,
            pageIndex: nextPageIndex,
        }))
    }

    const getStatusText = (status) => {
        switch (status) {
            case '1':
                return {
                    color: jsTheme[theme].colorTextSubtle,
                    text: t('swaptrade_order_status_succeed'),
                }
            case '2':
                return {
                    color: jsTheme[theme].colorTextError,
                    text: t('okd_upload_list_failed'),
                }
            default:
                return {
                    color: theme === 'dark' ? '#FEAE2B' : '#F6A623',
                    text: t('processing'),
                }
        }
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

    const renderItem = ({ item }) => {
        const status = getStatusText(item.status)

        return (
            <Pressable
                className="bg-[--color-background] flex flex-col"
                style={[proportStyles.mb20, proportStyles.br8, proportStyles.gap8]}
                activeOpacity={0.8}
                onPress={() => {
                    navigation.navigate('TransactionDetail', {
                        type: 2,
                        ...item,
                    })
                }}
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
                        style={[proportStyles.fs14, { color: getStatusText(item.status).color }]}
                        className="font-[500]"
                        useFontForAllLanguages
                    >
                        {status.text}
                    </AppText>
                </View>

                <View
                    style={[styles.divider, { backgroundColor: jsTheme[theme].colorBorderLine }]}
                />
            </Pressable>
        )
    }

    const isInternalTab = activeTab === TAB_INTERNAL

    return (
        <View className="flex-1 bg-[--color-background]" style={proportStyles.pb16}>
            <View
                style={[styles.tabBarWrapper, { borderBottomColor: colors.colorBorderLine }]}
            >
                <View style={styles.tabBar}>
                    {tabs.map((label, index) => {
                        const isActive = activeTab === index
                        return (
                            <Pressable
                                key={label}
                                style={styles.tabItem}
                                onPress={() => setActiveTab(index)}
                            >
                                <AppText
                                    fontFamily={isActive ? 'semibold' : 'medium'}
                                    className={
                                        isActive
                                            ? 'text-[--color-text]'
                                            : 'text-[--color-text-subtle]'
                                    }
                                    style={styles.tabText}
                                    useFontForAllLanguages
                                >
                                    {label}
                                </AppText>
                                {isActive ? (
                                    <View
                                        style={[
                                            styles.tabIndicator,
                                            { backgroundColor: colors.colorText },
                                        ]}
                                    />
                                ) : null}
                            </Pressable>
                        )
                    })}
                </View>
            </View>

            {isInternalTab ? (
                <InternalTransferRecordList
                    direction={2}
                    ListHeaderComponent={({ refreshing, onRefresh }) => (
                        <View style={proportStyles.ph20}>
                            <RechargeNotReceivedBanner
                                message={t('internal_transfer_not_received_refresh')}
                                onRefresh={onRefresh}
                                refreshing={refreshing}
                            />
                        </View>
                    )}
                />
            ) : (
                <FlatList
                    data={recodeList}
                    keyExtractor={(_, index) => `recode-${index}`}
                    renderItem={renderItem}
                    contentContainerStyle={[
                        proportStyles.pb16,
                        proportStyles.ph20,
                        { flexGrow: 1 },
                    ]}
                    onEndReached={handleLoadMore}
                    onEndReachedThreshold={0.2}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            tintColor="#d9d9d9"
                            refreshing={refreshing}
                            onRefresh={handleRefresh}
                        />
                    }
                    ListHeaderComponent={
                        <RechargeNotReceivedBanner
                            onRefresh={handleRefresh}
                            refreshing={refreshing}
                        />
                    }
                    ListEmptyComponent={
                        refreshing ? (
                            <TradeOrdersListSkeleton includeHorizontalPadding={false} />
                        ) : (
                            <EmptyDataComponent
                                showEmpty={true}
                                customText={t('common_no_related_data')}
                            />
                        )
                    }
                    ListFooterComponent={
                        loadingMore ? (
                            <View
                                className="items-center justify-center"
                                style={proportStyles.pv12}
                            >
                                <ActivityIndicator size="small" color={colors.colorTextSubtle} />
                            </View>
                        ) : null
                    }
                />
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    tabBarWrapper: {
        paddingHorizontal: ps(20),
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    tabBar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: ps(24),
    },
    tabItem: {
        height: pv(44),
        justifyContent: 'center',
        alignItems: 'center',
    },
    tabText: {
        fontSize: pf(16),
        lineHeight: pf(22),
    },
    tabIndicator: {
        position: 'absolute',
        bottom: 0,
        width: ps(16),
        height: pv(2),
        borderRadius: ps(1),
    },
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
