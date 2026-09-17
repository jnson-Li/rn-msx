import React from 'react'
import { View, FlatList, Platform, RefreshControl, StyleSheet, Pressable } from 'react-native'
import { useState, useEffect, useCallback } from 'react'
import { HStack } from '@/components/ui'
import { stockHisOrders, stockHisLimitOrders } from '@/api/us-trade.js'
import {
    formatSpotHoldingPairBase,
    getSpotStockTypeBySource,
} from '@/features/trade/shared/constants/tradeModes'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/native'
import { canNavigateRwaSpotChart, navigateToStonks100Chart } from '@/utils/rwaSpotChartNav.js'
import { getFormatTimeStr } from '@/utils/data.js'
import { emitter } from '@/utils/bus.js'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import AppText from '@/components/AppText'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'
import TradeOrdersListSkeleton from '@/views/trade/components/TradeOrdersListSkeleton'
import { useSelector } from 'react-redux'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

const isBuySide = (side) => String(side || '').toUpperCase() === 'BUY'

const OrderHistory = ({
    statusFilter = null,
    removeTopPadding = false,
    fillContainer = false,
    source = 'all',
}) => {
    const navigation = useNavigation()
    const { t, i18n } = useTranslation()
    const priceColorConfig = useSelector((state) => state.user.priceColorConfig)
    const [orderHistoryList, setOrderHistoryList] = useState([])
    const [loading, setLoading] = useState(true)

    const getSideLabel = useCallback(
        (side) => {
            return side === 'BUY' ? t('stonks_history_buy') : t('stonks_history_sell')
        },
        [i18n?.language],
    )

    const resolveOrderStockType = useCallback(
        (item) => item?.stockType ?? getSpotStockTypeBySource(source),
        [source],
    )

    const getOrderDisplaySymbol = useCallback(
        (item) => formatSpotHoldingPairBase(item?.symbol, resolveOrderStockType(item)) || '--',
        [resolveOrderStockType],
    )

    const formatDealPrice = (item) => {
        const avg = item?.avgPrice != null ? item.avgPrice : ''
        const entrustPrice = item?.price != null ? item.price : ''
        if (avg === '' && entrustPrice === '') return ''
        return `${formatNumberWithCommasFixed2(avg)}/${formatNumberWithCommasFixed2(entrustPrice)}`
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
                        ? loading
                            ? styles.loadingListContent
                            : [
                                  styles.emptyListContent,
                                  fillContainer && styles.emptyListContentFill,
                              ]
                        : undefined
                }
                renderItem={({ item, index }) => (
                    <View
                        key={index}
                        className="border-b border-[--color-border-line]"
                        style={styles.card}
                    >
                        <HStack className="items-center justify-between">
                            <HStack className="items-center">
                                <View
                                    className="flex-row items-center justify-center rounded-md"
                                    style={[
                                        styles.sideBadge,
                                        i18n.language !== 'en' && Platform.OS == 'android'
                                            ? styles.sideBadgeAndroid
                                            : styles.sideBadgeDefault,
                                        {
                                            backgroundColor: isBuySide(item.side)
                                                ? priceColorConfig?.upColor || '#00C805'
                                                : priceColorConfig?.downColor || '#FF5000',
                                        },
                                    ]}
                                >
                                    <AppText
                                        className="text-[#fff]"
                                        style={styles.sideBadgeText}
                                        fontFamily="regular"
                                    >
                                        {getSideLabel(item.side)}
                                    </AppText>
                                </View>
                                <Pressable
                                    onPress={() =>
                                        navigateToStonks100Chart(navigation, {
                                            ...item,
                                            stockType: resolveOrderStockType(item),
                                        })
                                    }
                                    hitSlop={6}
                                    disabled={!canNavigateRwaSpotChart(item?.symbol)}
                                >
                                    <HStack className="items-center">
                                        <AppText
                                            className="font-[500] text-[--color-text]"
                                            style={styles.symbolText}
                                            fontFamily="medium"
                                            useFontForAllLanguages
                                        >
                                            {getOrderDisplaySymbol(item)}
                                        </AppText>
                                        <AppText
                                            className="font-[500] text-[--color-text]"
                                            style={styles.symbolText}
                                            fontFamily="medium"
                                            useFontForAllLanguages
                                        >
                                            /USDT
                                        </AppText>
                                    </HStack>
                                </Pressable>
                            </HStack>
                            {!isTradeHistoryMode &&
                                (item.status == 4 ? (
                                    <AppText
                                        className="text-[--color-text-subtle] font-[500]"
                                        style={styles.statusText}
                                        fontFamily="medium"
                                    >
                                        {`${t('swaptrade_list_colored_canceled')}`}
                                    </AppText>
                                ) : item.status == 2 ? (
                                    <AppText
                                        className="text-[--color-text-green-deep] font-[500]"
                                        style={styles.statusText}
                                        fontFamily="medium"
                                    >
                                        {`${t('stonks_filled_full')}`}
                                    </AppText>
                                ) : item.status == 3 ? (
                                    <AppText
                                        className="text-[--color-text-green-deep] font-[500]"
                                        style={styles.statusText}
                                        fontFamily="medium"
                                    >
                                        {`${t('stonks_partially_filled')}`}
                                    </AppText>
                                ) : (
                                    <AppText
                                        className="text-[--color-text] font-[500]"
                                        style={styles.statusText}
                                        fontFamily="medium"
                                    >
                                        {`${t('commonall_resultpage_tag_failed')}`}
                                    </AppText>
                                ))}
                        </HStack>
                        {isTradeHistoryMode ? (
                            <>
                                <HStack className="items-center justify-between">
                                    <AppText
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                        fontFamily="regular"
                                    >
                                        {t('xcard_order_id')}
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.valueText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {item?.orderNo ?? '--'}
                                    </AppText>
                                </HStack>
                                <HStack className="items-center justify-between">
                                    <AppText
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                        fontFamily="regular"
                                    >
                                        {t('commonall_enterfield_title_type')}
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.valueText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {i18n.language.startsWith('zh') ||
                                        i18n.language.includes('hant')
                                            ? formatOrderType(item?.type).slice(0, 2)
                                            : formatOrderType(item?.type)}
                                    </AppText>
                                </HStack>
                                <HStack className="items-center justify-between">
                                    <AppText
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                        fontFamily="regular"
                                    >
                                        {`${t('commonall_enterfield_title_price')} (USDT)`}
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.valueText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {Number(item?.type) === 2 && Number(item?.price) === 0
                                            ? '--'
                                            : formatNumberWithCommasFixed2(item?.price, '--')}
                                    </AppText>
                                </HStack>
                                <HStack className="items-center justify-between">
                                    <AppText
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                        fontFamily="regular"
                                        useFontForAllLanguages
                                    >
                                        {`${t('stonks_filled_quantity')} (${getOrderDisplaySymbol(item)})`}
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.valueText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {item?.filledVol ?? '--'}
                                    </AppText>
                                </HStack>
                                <HStack className="items-center justify-between">
                                    <AppText
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                        fontFamily="regular"
                                    >
                                        {`${t('commonall_column_tab_fees')} (USDT)`}
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.valueText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {formatNumberWithCommasFixed2(item?.fee, '0.00')}
                                    </AppText>
                                </HStack>
                                <HStack className="items-center justify-between">
                                    <AppText
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                        fontFamily="regular"
                                    >
                                        {`${t('rwa_currency_unit_amt')} (USDT)`}
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.valueText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {formatNumberWithCommasFixed2(item?.filledAmt, '0.00')}
                                    </AppText>
                                </HStack>
                                <HStack className="items-center justify-between">
                                    <AppText
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                        fontFamily="regular"
                                    >
                                        {`${t('stonks_average_fill_price')} (USDT)`}
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.valueText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {formatNumberWithCommasFixed2(item?.avgPrice, '0.00')}
                                    </AppText>
                                </HStack>
                                <HStack className="items-center justify-between">
                                    <AppText
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                        fontFamily="regular"
                                    >
                                        {`${t('swaptrade_home_txs_time')}`}
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.valueText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {item?.tradedTime
                                            ? getFormatTimeStr(item.tradedTime)
                                            : isTradeHistoryMode
                                              ? '--'
                                              : ''}
                                    </AppText>
                                </HStack>
                            </>
                        ) : (
                            <>
                                <HStack className="items-center justify-between">
                                    <AppText
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                        fontFamily="regular"
                                    >
                                        {`${t('ok_component_okline_trade_record_filled')}${t('commonall_enterfield_title_price')} (USDT)`}
                                    </AppText>
                                    <AppText
                                        className="font-[500] text-[--color-text]"
                                        style={styles.valueText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {formatDealPrice(item)}
                                    </AppText>
                                </HStack>
                                <HStack className="items-center justify-between">
                                    <AppText
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                        fontFamily="regular"
                                    >
                                        {`${t('ok_component_okline_onchart_tooltip_order_quantity')} (${getOrderDisplaySymbol(item)})`}
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.valueText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {item?.volume ?? ''}
                                    </AppText>
                                </HStack>
                                <HStack className="items-center justify-between">
                                    <AppText
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                        fontFamily="regular"
                                    >
                                        {t('commonall_enterfield_title_type')}
                                    </AppText>
                                    <AppText
                                        className="font-[500] text-[--color-text]"
                                        style={styles.valueText}
                                        fontFamily="medium"
                                    >
                                        {formatOrderType(item.type)}
                                    </AppText>
                                </HStack>
                                <HStack className="items-center justify-between">
                                    <AppText
                                        className="text-[--color-text-weak]"
                                        style={styles.metaText}
                                        fontFamily="regular"
                                    >
                                        {`${t('swaptrade_home_txs_time')}`}
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.valueText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {item?.createTime
                                            ? getFormatTimeStr(item.createTime)
                                            : isTradeHistoryMode
                                              ? '--'
                                              : ''}
                                    </AppText>
                                </HStack>
                                {item.status == 4 && (
                                    <HStack className="items-center justify-between">
                                        <AppText
                                            className="text-[--color-text-weak]"
                                            style={styles.metaText}
                                            fontFamily="regular"
                                        >
                                            {t('stonks_cancel_time')}
                                        </AppText>
                                        <AppText
                                            className="text-[--color-text]"
                                            style={styles.valueText}
                                            fontFamily="medium"
                                            useFontForAllLanguages
                                        >
                                            {item?.cancelTime != 0
                                                ? getFormatTimeStr(item.cancelTime)
                                                : '--'}
                                        </AppText>
                                    </HStack>
                                )}
                            </>
                        )}
                    </View>
                )}
                ListEmptyComponent={
                    loading ? (
                        <TradeOrdersListSkeleton includeHorizontalPadding={false} />
                    ) : (
                        <View
                            style={styles.emptyStateWrap}
                            className="flex-col items-center justify-center flex-1"
                        >
                            <NoDataIcon size={108} fill={''} />
                            <AppText
                                className="text-[12px] font-[400] text-center text-[--color-text] mt-[20px]"
                                style={styles.noDataText}
                                fontFamily="regular"
                            >
                                {statusFilter && statusFilter === 2
                                    ? t('stonks_new_rwa_trade_history')
                                    : t('stonks_new_rwa_no_commission_order')}
                            </AppText>
                        </View>
                    )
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
        borderRadius: scaleUp(4),
        paddingHorizontal: scaleUp(4),
        paddingVertical: scaleUpVertical(3),
        marginRight: scaleUp(8),
        alignItems: 'center',
        justifyContent: 'center',
    },
    sideBadgeText: {
        color: '#fff',
        fontSize: scaleUpFont(12),
        includeFontPadding: false,
    },
    // sideBadgeText: {
    //     color: '#fff',
    //     fontSize: scaleUpFont(12),
    //     includeFontPadding: false,
    //     textAlignVertical: 'bottom',
    // },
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
    loadingListContent: {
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
