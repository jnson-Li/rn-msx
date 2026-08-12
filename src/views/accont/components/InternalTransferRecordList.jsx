import React, { useCallback, useEffect, useState } from 'react'
import { View, FlatList, ActivityIndicator, TouchableOpacity, RefreshControl } from 'react-native'
import AppText from '@/components/AppText'
import { getInternalTransferRecord } from '@/api/us-trade'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { truncateDecimalTrimZero } from '@/utils/utils'
import { useSelector } from 'react-redux'
import { useNavigation } from '@react-navigation/core'
import { jsTheme } from '@/theme/jstheme'
import { proportStyles } from '@/styles/proportStyles'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import TradeOrdersListSkeleton from '@/views/trade/components/TradeOrdersListSkeleton'

const DEFAULT_PAGE_SIZE = 10
const AMOUNT_OUT_COLOR = '#FF5000'
const AMOUNT_IN_COLOR = '#00C805'

/**
 * 内部转账记录列表
 * @param {object} props
 * @param {number} [props.direction=0] 方向：0-全部 1-转出 2-转入
 * @param {number} [props.status=0] 审核状态：0-全部 1-待审核 2-通过 3-拒绝 4-最终失败
 * @param {number} [props.pageSize=10]
 * @param {object} [props.contentContainerStyle]
 * @param {Function} [props.renderItem] 自定义行渲染，默认使用内置样式
 * @param {Function} [props.onItemPress] 点击行回调
 * @param {React.ReactNode | Function} [props.ListHeaderComponent]
 *   可为节点，或 `({ refreshing, onRefresh }) => ReactNode`
 */
export default function InternalTransferRecordList({
    direction = 0,
    status = 0,
    pageSize = DEFAULT_PAGE_SIZE,
    contentContainerStyle,
    renderItem: customRenderItem,
    onItemPress,
    ListHeaderComponent,
}) {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const { theme, priceColorConfig } = useSelector((state) => state.user)
    const colors = jsTheme[theme]

    const [refreshing, setRefreshing] = useState(true)
    const [loadingMore, setLoadingMore] = useState(false)
    const [hasMore, setHasMore] = useState(true)
    const [pageIndex, setPageIndex] = useState(1)
    const [list, setList] = useState([])

    const resolveHasMore = (nextPageIndex, newList, total) => {
        if (total > 0) {
            return nextPageIndex * pageSize < total
        }
        return newList.length === pageSize && newList.length > 0
    }

    const fetchList = useCallback(
        (nextPageIndex, isRefresh = false) => {
            if (isRefresh) setRefreshing(true)
            else setLoadingMore(true)

            return getInternalTransferRecord({
                pageIndex: nextPageIndex,
                pageSize,
                direction,
                status,
            })
                .then((res) => {
                    const newList = res.data?.list || []
                    const total = res.data?.count || res.data?.total || 0
                    setHasMore(resolveHasMore(nextPageIndex, newList, total))
                    if (nextPageIndex === 1) {
                        setList(newList)
                    } else {
                        setList((prev) => [...prev, ...newList])
                    }
                    return newList
                })
                .catch(() => {
                    if (nextPageIndex === 1) {
                        setList([])
                        setHasMore(false)
                    }
                })
                .finally(() => {
                    if (isRefresh) setRefreshing(false)
                    else setLoadingMore(false)
                })
        },
        [direction, pageSize, status],
    )

    useEffect(() => {
        setPageIndex(1)
        setHasMore(true)
        fetchList(1, true)
    }, [fetchList])

    const handleRefresh = useCallback(() => {
        setPageIndex(1)
        setHasMore(true)
        fetchList(1, true)
    }, [fetchList])

    const handleLoadMore = () => {
        if (refreshing || loadingMore || !hasMore) return
        const nextPageIndex = pageIndex + 1
        setPageIndex(nextPageIndex)
        fetchList(nextPageIndex, false)
    }

    const getDirectionText = (itemDirection) => {
        if (Number(itemDirection) === 2) return t('internal_transfer_direction_in')
        return t('internal_transfer_direction_out')
    }

    const getStatusText = (itemStatus) => {
        switch (Number(itemStatus)) {
            case 1:
                return {
                    color: colors.colorTextSubtle,
                    text: t('internal_transfer_status_pending'),
                }
            case 2:
                return {
                    color: colors.colorTextSubtle,
                    text: t('swaptrade_order_status_succeed'),
                }
            case 3:
                return {
                    color: colors.colorTextError,
                    text: t('internal_transfer_status_rejected'),
                }
            case 4:
                return {
                    color: colors.colorTextError,
                    text: t('internal_transfer_status_failed'),
                }
            default:
                return {
                    color: colors.colorTextSubtle,
                    text: t('processing'),
                }
        }
    }

    const formatAmount = (item) => {
        const amount = truncateDecimalTrimZero(Number(item.amount || 0), 6, true)
        return Number(item.direction) === 2 ? `+${amount}` : `-${amount}`
    }

    const getAmountColor = (itemDirection) => {
        if (Number(itemDirection) === 2) {
            return priceColorConfig?.upColor || AMOUNT_IN_COLOR
        }
        return priceColorConfig?.downColor || AMOUNT_OUT_COLOR
    }

    const handleItemPress = useCallback(
        (item) => {
            if (onItemPress) {
                onItemPress(item)
                return
            }
            navigation.navigate('TransactionDetail', {
                bizType: 'internal_transfer',
                ...item,
                coin: item.coin || item.symbol || 'USDT',
            })
        },
        [navigation, onItemPress],
    )

    const defaultRenderItem = ({ item }) => {
        const statusInfo = getStatusText(item.status)
        const timeValue = item.applyTime
        const content = (
            <View
                className="flex flex-col"
                style={[
                    proportStyles.ph20,
                    proportStyles.gap8,
                    proportStyles.pt24,
                    proportStyles.pb16,
                ]}
            >
                <View className="flex-row items-center justify-between">
                    <AppText
                        fontFamily="medium"
                        className="font-[500] text-[--color-text]"
                        style={proportStyles.fs16}
                        useFontForAllLanguages
                    >
                        {getDirectionText(item.direction)} {item.coin}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        className="font-[500]"
                        style={[proportStyles.fs16, { color: getAmountColor(item.direction) }]}
                        useFontForAllLanguages
                    >
                        {formatAmount(item)}
                    </AppText>
                </View>

                <View className="flex-row items-center justify-between">
                    <AppText
                        fontFamily="regular"
                        className="font-[400] text-[--color-text-subtle]"
                        style={proportStyles.fs12}
                        useFontForAllLanguages
                    >
                        {timeValue ? dayjs(timeValue).format('YYYY/MM/DD HH:mm:ss') : '--'}
                    </AppText>
                    <AppText
                        fontFamily="regular"
                        style={[proportStyles.fs12, { color: statusInfo.color }]}
                        className="font-[400]"
                    >
                        {statusInfo.text}
                    </AppText>
                </View>
            </View>
        )

        return (
            <View className="border-b border-[--color-border-line] bg-[--color-background]">
                <TouchableOpacity activeOpacity={0.8} onPress={() => handleItemPress(item)}>
                    {content}
                </TouchableOpacity>
            </View>
        )
    }

    const resolvedHeader =
        typeof ListHeaderComponent === 'function'
            ? ListHeaderComponent({
                  refreshing,
                  onRefresh: handleRefresh,
              })
            : ListHeaderComponent

    return (
        <FlatList
            data={list}
            keyExtractor={(item, index) => `internal-transfer-${item.id ?? item.orderId ?? index}`}
            renderItem={customRenderItem || defaultRenderItem}
            contentContainerStyle={[proportStyles.pb16, { flexGrow: 1 }, contentContainerStyle]}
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
            ListHeaderComponent={resolvedHeader}
            ListEmptyComponent={
                refreshing ? (
                    <TradeOrdersListSkeleton />
                ) : (
                    <EmptyDataComponent
                        showEmpty={true}
                        customText={t('common_no_related_data')}
                    />
                )
            }
            ListFooterComponent={
                loadingMore ? (
                    <View className="items-center justify-center" style={proportStyles.pv12}>
                        <ActivityIndicator size="small" color={colors.colorTextSubtle} />
                    </View>
                ) : null
            }
        />
    )
}
