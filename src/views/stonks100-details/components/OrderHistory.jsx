import React from 'react'
import { View, Text, FlatList, Platform, RefreshControl, StyleSheet } from 'react-native'
import { useState, useEffect } from 'react'
import { HStack } from '@/components/ui'
import { Image } from 'expo-image'
import { stockHisOrders } from '@/api/us-trade.js'
import { useTranslation } from 'react-i18next'
import { getFormatTimeStr } from '@/utils/data.js'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { useSelector } from 'react-redux'
import { emitter } from '@/utils/bus.js'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

const OrderHistory = ({ compact = false }) => {
    const { t, i18n } = useTranslation()
    const [orderHistoryList, setOrderHistoryList] = useState([])
    const [loading, setLoading] = useState(false)
    const { theme, priceColorConfig } = useSelector((state) => state.user)

    const getStockHisOrders = async () => {
        setLoading(true)
        try {
            const res = await stockHisOrders({
                symbol: '',
                userId: 1,
                pageIndex: 1,
                pageSize: 100000,
            })
            if (res && res.extra.code == 0) {
                if (res.data.list == null) {
                    setOrderHistoryList([])
                } else {
                    setOrderHistoryList(res.data.list)
                }
            }
        } catch (error) {
            console.log(error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        getStockHisOrders()
        emitter.on('DEALS_DONE', getStockHisOrders)
        return () => emitter.off('DEALS_DONE', getStockHisOrders)
    }, [])

    return (
        <View
            className="flex-1 bg-[--bg-color]"
            style={[styles.root, compact && styles.rootCompact]}
        >
            <FlatList
                data={orderHistoryList}
                contentContainerStyle={
                    orderHistoryList.length === 0 ? styles.emptyListContent : undefined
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
                                            backgroundColor:
                                                item.side === 'BUY'
                                                    ? priceColorConfig?.upColor || '#00C805'
                                                    : priceColorConfig?.downColor || '#FF5000',
                                        },
                                    ]}
                                >
                                    <Text className="text-[#fff]" style={styles.sideBadgeText}>
                                        {item.side === 'BUY'
                                            ? `${t('swaptrade_home_txs_buy')}`
                                            : `${t('swaptrade_home_txs_sell')}`}
                                    </Text>
                                </View>
                                <Text
                                    className="font-[500] text-[--color-text]"
                                    style={styles.symbolText}
                                >
                                    {item.symbol}.M
                                </Text>
                                <Text
                                    className="text-[--color-text-weak]"
                                    style={styles.symbolTextWeak}
                                >
                                    /USDT
                                </Text>
                            </HStack>
                            {item.status == 4 ? (
                                <Text
                                    className="text-[--color-text] font-[500]"
                                    style={styles.statusText}
                                >
                                    {`${t('swaptrade_list_colored_canceled')}`}
                                </Text>
                            ) : item.status == 2 ? (
                                <Text
                                    className="text-[--color-text] font-[500]"
                                    style={styles.statusText}
                                >
                                    {`${t('stonks_filled')}`}
                                </Text>
                            ) : (
                                <Text
                                    className="text-[--color-text] font-[500]"
                                    style={styles.statusText}
                                >
                                    {`${t('commonall_resultpage_tag_failed')}`}
                                </Text>
                            )}
                        </HStack>
                        <HStack className="items-center justify-between">
                            <Text className="text-[--color-text-weak]" style={styles.metaText}>
                                <Text>{`${t('ok_component_okline_depth_entrust_price')}`}</Text>
                                <Text>(USD)</Text>
                            </Text>
                            <Text
                                className="font-[500] text-[--color-text]"
                                style={styles.valueText}
                            >
                                {formatNumberWithCommasFixed2(item.price)}
                            </Text>
                        </HStack>
                        <HStack className="items-center justify-between">
                            <HStack>
                                <Text className="text-[--color-text-weak]" style={styles.metaText}>
                                    {t('stonks_filled_quantity')}
                                </Text>
                                <Text className="text-[--color-text-weak]" style={styles.metaText}>
                                    ({item.symbol}.M)
                                </Text>
                            </HStack>
                            <Text className="text-[--color-text]" style={styles.valueText}>
                                {item.volume}
                            </Text>
                        </HStack>
                        <HStack className="items-center justify-between">
                            <HStack>
                                <Text className="text-[--color-text-weak]" style={styles.metaText}>
                                    {`${t('stonks_average_fill_price')}`}
                                </Text>
                                <Text className="text-[--color-text-weak]" style={styles.metaText}>
                                    (USD)
                                </Text>
                            </HStack>
                            <Text
                                className="font-[500] text-[--color-text]"
                                style={styles.valueText}
                            >
                                {formatNumberWithCommasFixed2(item.avgPrice)}
                            </Text>
                        </HStack>
                        <HStack className="items-center justify-between">
                            <Text className="text-[--color-text-weak]" style={styles.metaText}>
                                {`${t('commonall_enterfield_text_amount_ccy')}`}
                            </Text>
                            <Text
                                className="font-[500] text-[--color-text]"
                                style={styles.valueText}
                            >
                                {item.avgPrice && item.volume
                                    ? `$${formatNumberWithCommasFixed2(item.avgPrice * item.volume)}`
                                    : '--'}
                            </Text>
                        </HStack>
                        <HStack className="items-center justify-between">
                            <Text className="text-[--color-text-weak]" style={styles.metaText}>
                                {`${t('swaptrade_home_txs_time')}`}
                            </Text>
                            <Text className="text-[--color-text]" style={styles.valueText}>
                                {getFormatTimeStr(item.createTime)}
                            </Text>
                        </HStack>
                    </View>
                )}
                ListEmptyComponent={
                    <View className="flex-1 flex-col items-center justify-center">
                        <NoDataIcon size={108} fill={''} />
                        <Text
                            className="text-[12px] font-[400] text-center text-[--color-text] mt-[20px]"
                            style={styles.noDataText}
                        >
                            {t('colisting_list_text_nodata')}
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
    rootCompact: {
        paddingHorizontal: 0,
        paddingTop: 0,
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
        paddingHorizontal: scaleUp(8),
        marginRight: scaleUp(8),
    },
    sideBadgeDefault: {
        paddingTop: scaleUpVertical(2),
        paddingBottom: scaleUpVertical(3),
    },
    sideBadgeAndroid: {
        paddingTop: scaleUpVertical(4),
        paddingBottom: scaleUpVertical(2),
    },
    sideBadgeText: {
        color: '#fff',
        fontSize: scaleUpFont(12),
        includeFontPadding: false,
        textAlignVertical: 'bottom',
    },
    symbolText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    statusText: {
        fontSize: scaleUpFont(13),
        lineHeight: scaleUpFont(18),
    },
    metaText: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(18),
    },
    valueText: {
        fontSize: scaleUpFont(12),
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
})

export default OrderHistory
