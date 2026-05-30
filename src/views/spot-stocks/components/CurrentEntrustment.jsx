import React, { use } from 'react'
import { View, Text, TouchableOpacity, FlatList, Platform, RefreshControl } from 'react-native'
import Animated from 'react-native-reanimated'
import { useState, useRef, useEffect, useCallback } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import { Image } from 'expo-image'
import { stockHisOrders, stockLimitOrders, stockCancel } from '@/api/us-trade.js'
import { useTranslation } from 'react-i18next'
import { getFormatTimeStr } from '@/utils/data.js'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { useSelector, useDispatch } from 'react-redux'
import { useToast } from '@/hooks/useToast.jsx'
import { emitter } from '@/utils/bus'
import useNestedScrolling from '@/hooks/useNestedScrolling'

const CurrentEntrustment = ({ outerScrollY, headerHeight, outerRef, scrollEnabled }) => {
    const { t, i18n } = useTranslation()
    const [currentOrderList, setCurrentOrderList] = useState([])
    const [loading, setLoading] = useState(false)
    const { theme, isLoggedIn, priceColorConfig } = useSelector((state) => state.user)
    const dispatch = useDispatch()
    const toast = useToast()
    const { scrollHandler, listRef } = useNestedScrolling(outerScrollY, headerHeight, outerRef)

    const getStockLimitOrders = useCallback(async () => {
        setLoading(true)
        try {
            const res = await stockLimitOrders({ symbol: '', userId: 1 })
            console.log('[ 当前委托 ] >', res.data)
            if (res && res.extra.code === 0) {
                setCurrentOrderList(res.data)
            }
        } catch (error) {
            console.error('[ getStockLimitOrders-error ] >', error)
        } finally {
            setLoading(false)
        }
    }, []) // 根据需要把依赖放入数组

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
    }, [isLoggedIn])

    // 在组件内
    useEffect(() => {
        emitter.on('DEALS_DONE', getStockLimitOrders)
        return () => emitter.off('DEALS_DONE', getStockLimitOrders)
    }, [])
    return (
        <View className="flex-1 px-4">
            <Animated.FlatList
                ref={listRef}
                data={currentOrderList}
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
                            <TouchableOpacity
                                className="bg-[--color-background-primary100] px-2  rounded-md flex-row items-center justify-center "
                                onPress={() => handleCancelOrder(item)}
                                style={{
                                    paddingBottom:
                                        i18n.language !== 'en' && Platform.OS == 'android' ? 5 : 3,
                                    paddingTop: 2,
                                }}
                            >
                                <Text
                                    className="text-[--color-text]"
                                    style={{
                                        textAlign: 'center',
                                        includeFontPadding: false,
                                        fontSize: 12,
                                    }}
                                >
                                    {/* 撤单 */}
                                    {t('stonks_cancelled_order')}
                                </Text>
                            </TouchableOpacity>
                        </HStack>
                        <HStack className=" items-center justify-between text-[12px]">
                            <HStack>
                                <Text className="text-[--color-text-weak]">{`${t('ok_component_okline_depth_entrust_price')}`}</Text>
                                <Text className="text-[--color-text-weak]">(USD)</Text>
                            </HStack>
                            <Text className="font-[500] text-[--color-text]">{item.price}</Text>
                        </HStack>
                        <HStack className=" items-center justify-between text-[12px]">
                            <HStack className="text-[--color-text-weak]">
                                <Text className="text-[--color-text-weak]">
                                    {t('ok_component_okline_onchart_tooltip_order_quantity')}
                                </Text>
                                <Text className="text-[--color-text-weak]">({item.symbol}.M)</Text>
                            </HStack>
                            <Text className="text-[--color-text]">{item.volume}</Text>
                        </HStack>

                        <HStack className=" items-center justify-between text-[12px]">
                            <HStack className="text-[--color-text-weak]">
                                <Text className="text-[--color-text-weak]">{`${t('stonks_average_fill_price')}`}</Text>
                                <Text className="text-[--color-text-weak]">(USD)</Text>
                            </HStack>
                            <Text className="font-[500] text-[--color-text]">
                                {item.avgPrice || '--'}
                            </Text>
                        </HStack>

                        <HStack className=" items-center justify-between text-[12px]">
                            <Text className="text-[--color-text-weak]">
                                {`${t('commonall_enterfield_text_amount_ccy')}`}
                            </Text>
                            <Text className="font-[500] text-[--color-text]">
                                {item.avgPrice && item.volume
                                    ? `$${(item.avgPrice * item.volume).toFixed(2)}`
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

                // refreshControl={
                //     <RefreshControl
                //         tintColor="#d9d9d9"
                //         refreshing={loading}
                //         onRefresh={() => {
                //             getStockLimitOrders()
                //         }}
                //     />
                // }
            />
        </View>
    )
}

export default CurrentEntrustment
