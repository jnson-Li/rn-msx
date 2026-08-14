import React, { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import {
    View,
    TouchableOpacity,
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
import { truncateDecimalTrimZero } from '@/utils/utils'
import { useSelector } from 'react-redux'
import { useNavigation, useRoute } from '@react-navigation/core'
import { jsTheme } from '@/theme/jstheme'
import { proportStyles } from '@/styles/proportStyles'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import InternalTransferRecordList from '@/views/accont/components/InternalTransferRecordList'
import TradeOrdersListSkeleton from '@/views/trade/components/TradeOrdersListSkeleton'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const ps = (n) => proportionalScale(n)
const pv = (n) => proportionalVerticalScale(n)
const pf = (n) => proportionalFontScale(n)

const TAB_WITHDRAW = 0
const TAB_INTERNAL = 1
const PAGE_SIZE = 10

const createPageState = () => ({
    pageIndex: 1,
    pageSize: PAGE_SIZE,
})

export default function WithdrawalRecord() {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const route = useRoute()
    const { theme } = useSelector((state) => state.user)
    const colors = jsTheme[theme]

    const initialTab = route.params?.tab === 'internal' ? TAB_INTERNAL : TAB_WITHDRAW
    const [activeTab, setActiveTab] = useState(initialTab)

    const [withdrawRefreshing, setWithdrawRefreshing] = useState(true)
    const [withdrawLoadingMore, setWithdrawLoadingMore] = useState(false)
    const [withdrawHasMore, setWithdrawHasMore] = useState(true)
    const [withdrawPageData, setWithdrawPageData] = useState(createPageState)
    const [withdrawList, setWithdrawList] = useState([])

    const tabs = useMemo(
        () => [t('account_asset_withdraw'), t('account_asset_internal_transfer')],
        [t],
    )

    useLayoutEffect(() => {
        navigation.setOptions({
            title: t('account_asset_withdraw') + t('account_asset_records'),
        })
    }, [navigation, t])

    const resolveHasMore = (pageIndex, pageSize, newList, total) => {
        if (total > 0) {
            return pageIndex * pageSize < total
        }
        return newList.length === pageSize && newList.length > 0
    }

    const getWithdrawList = useCallback((pageIndex, pageSize, isRefresh = false) => {
        if (isRefresh) setWithdrawRefreshing(true)
        else setWithdrawLoadingMore(true)

        getDepositWithdrawRecord({
            type: 1,
            pageIndex,
            pageSize,
        })
            .then((res) => {
                const newList = res.data?.list || []
                const total = res.data?.count || res.data?.total || 0
                setWithdrawHasMore(resolveHasMore(pageIndex, pageSize, newList, total))
                if (pageIndex === 1) {
                    setWithdrawList(newList)
                } else {
                    setWithdrawList((prevList) => [...prevList, ...newList])
                }
            })
            .finally(() => {
                if (isRefresh) setWithdrawRefreshing(false)
                else setWithdrawLoadingMore(false)
            })
    }, [])

    useEffect(() => {
        getWithdrawList(1, PAGE_SIZE, true)
    }, [getWithdrawList])

    const handleRefresh = useCallback(() => {
        setWithdrawPageData(createPageState())
        setWithdrawHasMore(true)
        getWithdrawList(1, PAGE_SIZE, true)
    }, [getWithdrawList])

    const handleLoadMore = () => {
        if (withdrawRefreshing || withdrawLoadingMore || !withdrawHasMore) return
        const nextPageIndex = withdrawPageData.pageIndex + 1
        getWithdrawList(nextPageIndex, withdrawPageData.pageSize, false)
        setWithdrawPageData((prev) => ({
            ...prev,
            pageIndex: nextPageIndex,
        }))
    }

    const getWithdrawStatusText = (status) => {
        switch (String(status)) {
            case '1':
                return {
                    color: colors.colorTextSubtle,
                    text: t('swaptrade_order_status_succeed'),
                }
            case '2':
                return {
                    color: colors.colorTextError,
                    text: t('okd_upload_list_failed'),
                }
            default:
                return {
                    color: colors.colorTextSubtle,
                    text: t('processing') + `(${t('stonks_estimated_1_15_minutes')})`,
                }
        }
    }

    const renderWithdrawItem = ({ item }) => {
        const status = getWithdrawStatusText(item.status)
        return (
            <View className="border-b border-[--color-border-line] bg-[--color-background]">
                <TouchableOpacity
                    className="flex flex-col"
                    style={[
                        proportStyles.ph20,
                        proportStyles.gap8,
                        proportStyles.pt24,
                        proportStyles.pb16,
                    ]}
                    activeOpacity={0.8}
                    onPress={() => {
                        navigation.navigate('TransactionDetail', {
                            type: 1,
                            ...item,
                        })
                    }}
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
                            -{truncateDecimalTrimZero(Number(item.amount), 6, true)}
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
            </View>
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
                <InternalTransferRecordList direction={1} />
            ) : (
                <FlatList
                    data={withdrawList}
                    keyExtractor={(item, index) => `withdraw-${item.id ?? item.orderId ?? index}`}
                    renderItem={renderWithdrawItem}
                    contentContainerStyle={[proportStyles.pb16, { flexGrow: 1 }]}
                    onEndReached={handleLoadMore}
                    onEndReachedThreshold={0.2}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            tintColor="#d9d9d9"
                            refreshing={withdrawRefreshing}
                            onRefresh={handleRefresh}
                        />
                    }
                    ListEmptyComponent={
                        withdrawRefreshing ? (
                            <TradeOrdersListSkeleton />
                        ) : (
                            <EmptyDataComponent
                                showEmpty={true}
                                customText={t('common_no_related_data')}
                            />
                        )
                    }
                    ListFooterComponent={
                        withdrawLoadingMore ? (
                            <View
                                className="items-center justify-center"
                                style={proportStyles.pv12}
                            >
                                <ActivityIndicator
                                    size="small"
                                    color={colors.colorTextSubtle}
                                />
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
})
