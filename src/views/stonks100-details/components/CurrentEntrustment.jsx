import React from 'react'
import {
    View,
    Text,
    TouchableOpacity,
    FlatList,
    Platform,
    RefreshControl,
    StyleSheet,
} from 'react-native'
import { useState, useEffect, useCallback } from 'react'
import { HStack } from '@/components/ui'
import { Image } from 'expo-image'
import { stockLimitOrders, stockCancel } from '@/api/us-trade.js'
import { useTranslation } from 'react-i18next'
import { getFormatTimeStr } from '@/utils/data.js'
import frameLightPic from '@/assets/images/frame-light.png'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import { useSelector } from 'react-redux'
import { useToast } from '@/hooks/useToast.jsx'
import { emitter } from '@/utils/bus'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

const CurrentEntrustment = () => {
    const { t, i18n } = useTranslation()
    const [currentOrderList, setCurrentOrderList] = useState([])
    const [loading, setLoading] = useState(false)
    const { theme, isLoggedIn, priceColorConfig } = useSelector((state) => state.user)
    const toast = useToast()

    const getStockLimitOrders = useCallback(async () => {
        setLoading(true)
        try {
            const res = await stockLimitOrders({ symbol: '', userId: 1 })
            if (res && res.extra.code === 0) {
                setCurrentOrderList(res.data)
            }
        } catch (error) {
            console.error('[ getStockLimitOrders-error ] >', error)
        } finally {
            setLoading(false)
        }
    }, [])

    const handleCancelOrder = async (item) => {
        const res = await stockCancel({
            userId: 1,
            orderId: item.id,
        })
        if (res.extra.code == 0) {
            toast.show({
                message: t('swaptrade_orders_text_details_canceled'),
                type: 'success',
            })
            emitter.emit('DEALS_DONE')
        } else {
            toast.show({
                message: res.extra.msg,
                type: 'error',
            })
        }
    }

    useEffect(() => {
        if (currentOrderList.length == 0 && isLoggedIn) {
            getStockLimitOrders()
        }
    }, [currentOrderList.length, getStockLimitOrders, isLoggedIn])

    useEffect(() => {
        emitter.on('DEALS_DONE', getStockLimitOrders)
        return () => emitter.off('DEALS_DONE', getStockLimitOrders)
    }, [getStockLimitOrders])

    return (
        <View className="flex-1" style={styles.root}>
            <FlatList
                data={currentOrderList}
                contentContainerStyle={
                    currentOrderList.length === 0 ? styles.emptyListContent : undefined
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
                            <TouchableOpacity
                                className="bg-[--color-background-primary100] flex-row items-center justify-center"
                                onPress={() => handleCancelOrder(item)}
                                style={[
                                    styles.cancelButton,
                                    i18n.language !== 'en' && Platform.OS == 'android'
                                        ? styles.cancelButtonAndroid
                                        : styles.cancelButtonDefault,
                                ]}
                            >
                                <Text
                                    className="text-[--color-text]"
                                    style={styles.cancelButtonText}
                                >
                                    {t('stonks_cancelled_order')}
                                </Text>
                            </TouchableOpacity>
                        </HStack>
                        <HStack className="items-center justify-between">
                            <HStack>
                                <Text className="text-[--color-text-weak]" style={styles.metaText}>
                                    {`${t('ok_component_okline_depth_entrust_price')}`}
                                </Text>
                                <Text className="text-[--color-text-weak]" style={styles.metaText}>
                                    (USD)
                                </Text>
                            </HStack>
                            <Text
                                className="font-[500] text-[--color-text]"
                                style={styles.valueText}
                            >
                                {item.price}
                            </Text>
                        </HStack>
                        <HStack className="items-center justify-between">
                            <HStack>
                                <Text className="text-[--color-text-weak]" style={styles.metaText}>
                                    {t('ok_component_okline_onchart_tooltip_order_quantity')}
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
                                {item.avgPrice || '--'}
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
                                    ? `$${(item.avgPrice * item.volume).toFixed(2)}`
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
                            getStockLimitOrders()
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
    cancelButton: {
        borderRadius: scaleUp(6),
        paddingHorizontal: scaleUp(8),
    },
    cancelButtonDefault: {
        paddingTop: scaleUpVertical(2),
        paddingBottom: scaleUpVertical(3),
    },
    cancelButtonAndroid: {
        paddingTop: scaleUpVertical(2),
        paddingBottom: scaleUpVertical(5),
    },
    cancelButtonText: {
        fontSize: scaleUpFont(12),
        textAlign: 'center',
        includeFontPadding: false,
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

export default CurrentEntrustment
