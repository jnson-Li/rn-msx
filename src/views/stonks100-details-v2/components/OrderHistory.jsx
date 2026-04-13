import React from 'react'
import { View, Text, FlatList, Platform, RefreshControl, StyleSheet, Pressable } from 'react-native'
import { useState, useEffect, useCallback } from 'react'
import { HStack } from '@/components/ui'
import { stockHisOrders, stockHisLimitOrders } from '@/api/us-trade.js'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/native'
import {
    canNavigateRwaSpotChart,
    navigateToStonks100Chart,
} from '@/utils/rwaSpotChartNav.js'
import { getFormatTimeStr } from '@/utils/data.js'
import { emitter } from '@/utils/bus.js'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import NoDataIcon from '@/assets/icon/NoDataIcon'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

const isBuySide = (side) => String(side || '').toUpperCase() === 'BUY'

const OrderHistory = ({ statusFilter = null, removeTopPadding = false, fillContainer = false }) => {
    const navigation = useNavigation()
    const { t, i18n } = useTranslation()
    const [orderHistoryList, setOrderHistoryList] = useState([])
    const [loading, setLoading] = useState(false)

    const getSideLabel = useCallback(
        (side) => {
            const lang = String(i18n?.language || '')
                .toLowerCase()
                .replace('_', '-')
            const isBuy = isBuySide(side)
            if (lang.startsWith('zh-tw') || lang.includes('hant')) {
                return isBuy ? '買' : '賣'
            }
            if (lang.startsWith('zh')) {
                return isBuy ? '买' : '卖'
            }
            return isBuy ? 'buy' : 'sell'
        },
        [i18n?.language],
    )

    const formatDealPrice = (item) => {
        const avg = item?.avgPrice != null ? item.avgPrice : ''
        const entrustPrice = item?.price != null ? item.price : ''
        if (avg === '' && entrustPrice === '') return ''
        return `${avg}/${entrustPrice}`
    }

    const formatOrderType = (type) => {
        if (Number(type) === 1) return t('stonks_limit_order')
        if (Number(type) === 2) return t('stonks_market_order')
        return '--'
    }

    const isTradeHistoryMode = Number(statusFilter) === 2

    const getStockHisOrders = async () => {
        // 切换 tab 或重新请求时先清空，避免复用上一个 tab 的列表数据
        setOrderHistoryList([])
        setLoading(true)
        try {
            const requestData = {
                symbol: '',
                userId: 1,
                pageIndex: 1,
                pageSize: 100000,
            }
            const fetcher = isTradeHistoryMode ? stockHisOrders : stockHisLimitOrders
            const res = await fetcher(requestData)
            if (res && res.extra.code == 0) {
                const list = Array.isArray(res?.data?.list)
                    ? res.data.list
                    : Array.isArray(res?.data)
                      ? res.data
                      : []
                setOrderHistoryList(list)
            } else {
                setOrderHistoryList([])
            }
        } catch (error) {
            console.log(error)
            setOrderHistoryList([])
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        getStockHisOrders()
        emitter.on('DEALS_DONE', getStockHisOrders)
        return () => emitter.off('DEALS_DONE', getStockHisOrders)
    }, [isTradeHistoryMode])

    const displayOrderHistoryList = Array.isArray(orderHistoryList)
        ? orderHistoryList.filter((item) => {
              if (statusFilter == null) return true
              return Number(item?.status) === Number(statusFilter)
          })
        : []

    return (
        <View
            className="flex-1 bg-[--bg-color] "
            style={[
                styles.root,
                removeTopPadding && styles.rootNoTopPadding,
                fillContainer && styles.rootFill,
            ]}
        >
            <FlatList
                data={displayOrderHistoryList}
                style={fillContainer ? styles.listFill : undefined}
                contentContainerStyle={
                    displayOrderHistoryList.length === 0
                        ? [styles.emptyListContent, fillContainer && styles.emptyListContentFill]
                        : undefined
                }
                renderItem={({ item, index }) => (
                    <View
                        key={index}
                        className="border-b border-[--color-border-line]"
                        style={styles.card}
                    >
                        <HStack className="justify-between items-center">
                            <HStack className="items-center">
                                <View
                                    className={`flex-row items-center justify-center rounded-md ${
                                        isBuySide(item.side) ? 'bg-[#00C805]' : 'bg-[#FF5000]'
                                    }`}
                                    style={[
                                        styles.sideBadge,
                                        i18n.language !== 'en' && Platform.OS == 'android'
                                            ? styles.sideBadgeAndroid
                                            : styles.sideBadgeDefault,
                                    ]}
                                >
                                    <Text className="text-[#fff]" style={styles.sideBadgeText}>
                                        {getSideLabel(item.side)}
                                    </Text>
                                </View>
                                <Pressable
                                    onPress={() => navigateToStonks100Chart(navigation, item)}
                                    hitSlop={6}
                                    disabled={!canNavigateRwaSpotChart(item?.symbol)}
                                >
                                    <HStack className="items-center">
                                        <Text
                                            className="font-[500] text-[--color-text]"
                                            style={styles.symbolText}
                                        >
                                            {item?.symbol ? `${item.symbol}.M` : ''}
                                        </Text>
                                        <Text
                                            className="font-[500] text-[--color-text]"
                                            style={styles.symbolText}
                                        >
                                            /USDT
                                        </Text>
                                    </HStack>
                                </Pressable>
                            </HStack>
                            {!isTradeHistoryMode &&
                                (item.status == 4 ? (
                                    <Text
                                        className="text-[--color-text-subtle] font-[500]"
                                        style={styles.statusText}
                                    >
                                        {`${t('swaptrade_list_colored_canceled')}`}
                                    </Text>
                                ) : item.status == 2 ? (
                                    <Text
                                        className="text-[--color-text-green-deep] font-[500]"
                                        style={styles.statusText}
                                    >
                                        {`${t('stonks_filled_full')}`}
                                    </Text>
                                ) : (
                                    <Text
                                        className="text-[--color-text] font-[500]"
                                        style={styles.statusText}
                                    >
                                        {`${t('commonall_resultpage_tag_failed')}`}
                                    </Text>
                                ))}
                        </HStack>
                        {isTradeHistoryMode ? (
                            <>
                                <HStack className="justify-between items-center">
                                    <Text
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                    >
                                        {t('xcard_order_id')}
                                    </Text>
                                    <Text className="text-[--color-text]" style={styles.valueText}>
                                        {item?.orderNo ?? '--'}
                                    </Text>
                                </HStack>
                                <HStack className="justify-between items-center">
                                    <Text
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                    >
                                        {t('commonall_enterfield_title_type')}
                                    </Text>
                                    <Text className="text-[--color-text]" style={styles.valueText}>
                                        {i18n.language.startsWith('zh') ||
                                        i18n.language.includes('hant')
                                            ? formatOrderType(item?.type).slice(0, 2)
                                            : formatOrderType(item?.type)}
                                    </Text>
                                </HStack>
                                <HStack className="justify-between items-center">
                                    <Text
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                    >
                                        {`${t('commonall_enterfield_title_price')} (USDT)`}
                                    </Text>
                                    <Text className="text-[--color-text]" style={styles.valueText}>
                                        {item?.price ?? '--'}
                                    </Text>
                                </HStack>
                                <HStack className="justify-between items-center">
                                    <Text
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                    >
                                        {`${t('stonks_filled_quantity')} (${item?.symbol + '.M' || '--'})`}
                                    </Text>
                                    <Text className="text-[--color-text]" style={styles.valueText}>
                                        {item?.filledVol ?? '--'}
                                    </Text>
                                </HStack>
                                <HStack className="justify-between items-center">
                                    <Text
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                    >
                                        {`${t('commonall_column_tab_fees')} (USDT)`}
                                    </Text>
                                    <Text className="text-[--color-text]" style={styles.valueText}>
                                        {item?.fee ?? '--'}
                                    </Text>
                                </HStack>
                                <HStack className="justify-between items-center">
                                    <Text
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                    >
                                        {`${t('rwa_currency_unit_amt')} (USDT)`}
                                    </Text>
                                    <Text className="text-[--color-text]" style={styles.valueText}>
                                        {item?.filledAmt ?? '--'}
                                    </Text>
                                </HStack>
                            </>
                        ) : (
                            <>
                                <HStack className="justify-between items-center">
                                    <Text
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                    >
                                        {`${t('ok_component_okline_trade_record_filled')}${t('commonall_enterfield_title_price')} (USDT)`}
                                    </Text>
                                    <Text
                                        className="font-[500] text-[--color-text]"
                                        style={styles.valueText}
                                    >
                                        {formatDealPrice(item)}
                                    </Text>
                                </HStack>
                                <HStack className="justify-between items-center">
                                    <Text
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                    >
                                        {`${t('ok_component_okline_onchart_tooltip_order_quantity')} (${item?.symbol ?? ''})`}
                                    </Text>
                                    <Text className="text-[--color-text]" style={styles.valueText}>
                                        {item?.volume ?? ''}
                                    </Text>
                                </HStack>
                                <HStack className="justify-between items-center">
                                    <Text
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                    >
                                        {t('commonall_enterfield_title_type')}
                                    </Text>
                                    <Text
                                        className="font-[500] text-[--color-text]"
                                        style={styles.valueText}
                                    >
                                        {formatOrderType(item.type)}
                                    </Text>
                                </HStack>
                            </>
                        )}
                        <HStack className="justify-between items-center">
                            <Text className="text-[--color-text-weak]" style={styles.metaText}>
                                {`${t('swaptrade_home_txs_time')}`}
                            </Text>
                            <Text className="text-[--color-text]" style={styles.valueText}>
                                {item?.createTime
                                    ? getFormatTimeStr(item.createTime)
                                    : isTradeHistoryMode
                                      ? '--'
                                      : ''}
                            </Text>
                        </HStack>
                    </View>
                )}
                ListEmptyComponent={
                    <View
                        style={styles.emptyStateWrap}
                        className="flex-col flex-1 justify-center items-center"
                    >
                        <NoDataIcon size={108} fill={''} />
                        <Text
                            className="text-[12px] font-[400] text-center text-[--color-text] mt-[20px]"
                            style={styles.noDataText}
                        >
                            {statusFilter && statusFilter === 2
                                ? t('stonks_new_rwa_trade_history')
                                : t('stonks_new_rwa_no_commission_order')}
                        </Text>
                    </View>
                }
                keyExtractor={(item, index) => index.toString()}
                showsVerticalScrollIndicator={false}
                initialNumToRender={10}
                maxToRenderPerBatch={5}
                windowSize={5}
                refreshControl={
                    <RefreshControl
                        tintColor="#d9d9d9"
                        refreshing={loading}
                        onRefresh={() => {
                            getStockHisOrders()
                        }}
                    />
                }
            />
        </View>
    )
}

const styles = StyleSheet.create({
    root: {
        paddingHorizontal: scaleUp(16),
        paddingTop: scaleUpVertical(16),
    },
    rootNoTopPadding: {
        paddingTop: 0,
    },
    rootFill: {
        flex: 1,
    },
    listFill: {
        flex: 1,
    },
    card: {
        gap: scaleUpVertical(8),
        paddingVertical: scaleUpVertical(16),
    },
    topRow: {
        gap: scaleUp(8),
    },
    sideBadge: {
        borderRadius: scaleUp(6),
        width: scaleUp(24),
        height: scaleUp(24),
        marginRight: scaleUp(8),
        alignItems: 'center',
        justifyContent: 'center',
    },
    sideBadgeDefault: {
        paddingTop: 0,
        paddingBottom: 0,
    },
    sideBadgeAndroid: {
        paddingTop: 0,
        paddingBottom: 0,
    },
    sideBadgeText: {
        color: '#fff',
        fontSize: scaleUpFont(12),
        includeFontPadding: false,
        textAlignVertical: 'bottom',
    },
    symbolText: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(20),
    },
    statusText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(18),
    },
    metaText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(18),
    },
    valueText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(18),
    },
    emptyState: {
        paddingTop: scaleUpVertical(32),
    },
    emptyImage: {
        width: scaleUp(150),
        height: scaleUp(150),
    },
    emptyText: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(22),
    },
    symbolTextWeak: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(14),
    },
    noDataText: {
        fontSize: scaleUpFont(13),
        lineHeight: scaleUpFont(19),
    },
    emptyListContent: {
        flexGrow: 1,
    },
    /** 与 CurrentEntrustment 全屏空态一致（历史订单页） */
    emptyListContentFill: {
        justifyContent: 'center',
        minHeight: scaleUpVertical(260),
    },
    emptyStateWrap: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
})

export default OrderHistory
