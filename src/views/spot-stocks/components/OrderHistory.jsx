import React from 'react'
import { View, Text, DeviceEventEmitter, FlatList, Platform, RefreshControl } from 'react-native'
import { useState, useRef, useEffect, useContext } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import { Image } from 'expo-image'
import { stockHisOrders, stockLimitOrders, stockCancel } from '@/api/us-trade.js'
import { useTranslation } from 'react-i18next'
// import { AlertContext } from '@/layout/AlertContext'
import { getFormatTimeStr } from '@/utils/data.js'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { useSelector, useDispatch } from 'react-redux'
import { emitter } from '@/utils/bus.js'
import Animated from 'react-native-reanimated'
import useNestedScrolling from '@/hooks/useNestedScrolling'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'

const OrderHistory = ({ outerScrollY, headerHeight, outerRef, scrollEnabled }) => {
    const { t, i18n } = useTranslation()
    const [orderHistoryList, setOrderHistoryList] = useState([])
    const [loading, setLoading] = useState(false)
    const { theme, priceColorConfig } = useSelector((state) => state.user)
    const { scrollHandler, listRef } = useNestedScrolling(outerScrollY, headerHeight, outerRef)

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
        <View className="flex-1 px-4 pt-4 bg-[--bg-color]">
            <Animated.FlatList
                ref={listRef}
                data={orderHistoryList}
                renderItem={({ item, index }) => (
                    <View
                        key={index}
                        className="flex flex-col gap-[8px] py-[16px] border-b border-[--color-border-line]"
                    >
                        <HStack className="items-center justify-between ">
                            <HStack className="items-center gap-2">
                                <View
                                    style={{
                                        paddingBottom:
                                            i18n.language !== 'en' && Platform.OS == 'android'
                                                ? 2
                                                : 3,
                                        paddingTop:
                                            i18n.language !== 'en' && Platform.OS == 'android'
                                                ? 4
                                                : 2,
                                        backgroundColor:
                                            item.side === 'BUY'
                                                ? priceColorConfig?.upColor || '#00C805'
                                                : priceColorConfig?.downColor || '#FF5000',
                                    }}
                                    className="rounded-md px-2 flex-row items-center justify-center"
                                >
                                    <Text
                                        className={`text-[#fff]`}
                                        style={{
                                            includeFontPadding: false,
                                            textAlignVertical: 'bottom',
                                            fontSize: 12,
                                        }}
                                    >
                                        {item.side === 'BUY'
                                            ? `${t('swaptrade_home_txs_buy')}`
                                            : `${t('swaptrade_home_txs_sell')}`}
                                    </Text>
                                </View>

                                <Text className="font-[500] text-[--color-text]">
                                    {item.symbol}.M
                                </Text>
                            </HStack>

                            {item.status == 4 ? (
                                <Text className="text-[13px] text-[--color-text] font-[500]">{`${t(
                                    'swaptrade_list_colored_canceled',
                                )}`}</Text>
                            ) : item.status == 2 ? (
                                <Text className="text-[13px] text-[--color-text] font-[500]">{`${t(
                                    'stonks_filled',
                                )}`}</Text>
                            ) : (
                                <Text className="text-[13px] text-[--color-text] font-[500]">{`${t(
                                    'commonall_resultpage_tag_failed',
                                )}`}</Text>
                            )}
                        </HStack>
                        <HStack className=" items-center justify-between text-[12px]">
                            <Text className="text-[--color-text-weak]">
                                <Text>{`${t('ok_component_okline_depth_entrust_price')}`}</Text>
                                <Text>(USD)</Text>
                            </Text>
                            <Text className="font-[500] text-[--color-text]">
                                {formatNumberWithCommasFixed2(item.price)}
                            </Text>
                        </HStack>
                        <HStack className=" items-center justify-between text-[12px]">
                            <HStack>
                                <Text className="text-[--color-text-weak]">
                                    {t('stonks_filled_quantity')}
                                </Text>
                                <Text className="text-[--color-text-weak]">({item.symbol}.M)</Text>
                            </HStack>
                            <Text className="text-[--color-text]">{item.volume}</Text>
                        </HStack>

                        <HStack className=" items-center justify-between text-[12px]">
                            <HStack>
                                <Text className="text-[--color-text-weak]">{`${t('stonks_average_fill_price')}`}</Text>
                                <Text className="text-[--color-text-weak]">(USD)</Text>
                            </HStack>
                            <Text className="font-[500] text-[--color-text]">
                                {formatNumberWithCommasFixed2(item.avgPrice)}
                            </Text>
                        </HStack>

                        <HStack className=" items-center justify-between text-[12px]">
                            <Text className="text-[--color-text-weak]">
                                {`${t('commonall_enterfield_text_amount_ccy')}`}
                            </Text>
                            <Text className="font-[500] text-[--color-text]">
                                {item.avgPrice && item.volume
                                    ? `$${formatNumberWithCommasFixed2(item.avgPrice * item.volume)}`
                                    : '--'}
                            </Text>
                        </HStack>

                        <HStack className=" items-center justify-between text-[12px]">
                            <Text className="text-[--color-text-weak]">{`${t(
                                'swaptrade_home_txs_time',
                            )}`}</Text>
                            <Text className="text-[--color-text]">
                                {getFormatTimeStr(item.createTime)}
                            </Text>
                        </HStack>
                    </View>
                )}
                ListEmptyComponent={
                    <View className="flex-col items-center justify-center">
                        <Image
                            source={theme == 'light' ? frameLightPic : frameDarkPic}
                            style={{
                                width: 150,
                                height: 150,
                            }}
                            contentFit="contain"
                        />
                        <Text className="text-[16px] font-medium text-center text-[--color-text]">
                            {t('colisting_list_text_nodata')}
                        </Text>
                    </View>
                }
                keyExtractor={(item, index) => item.symbol}
                showsVerticalScrollIndicator={false}
                initialNumToRender={10}
                maxToRenderPerBatch={5}
                windowSize={5}
                onScroll={scrollHandler}
                scrollEventThrottle={16}
                overScrollMode={Platform.OS == 'android' ? 'never' : 'auto'}
                bounces={Platform.OS == 'android' ? false : true}
                nestedScrollEnabled={true}
                scrollEnabled={Platform.OS == 'android' ? scrollEnabled : true}
            />
        </View>
    )
}

export default OrderHistory
