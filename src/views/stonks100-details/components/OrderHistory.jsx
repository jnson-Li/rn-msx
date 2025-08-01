import React from 'react'
import { View, Text, TouchableOpacity, FlatList } from 'react-native'
import { useState, useRef, useEffect, useContext } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import { Image } from 'expo-image'
import { stockHisOrders, stockLimitOrders, stockCancel } from '@/api/us-trade.js'
import { useTranslation } from 'react-i18next'
import { AlertContext } from '@/layout/AlertContext'
import { getFormatTimeStr } from '@/utils/data.js'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { useSelector, useDispatch } from 'react-redux'

const OrderHistory = ({ times }) => {
    const { t, i18n } = useTranslation()
    const [orderHistoryList, setOrderHistoryList] = useState([])
    const { showAlert } = useContext(AlertContext)
    const [isAuthenticated, setisAuthenticated] = useState(true)
    const [loading, setLoading] = useState(false)
    const theme = useSelector((state) => state.user.theme)

    useEffect(() => {
        if (isAuthenticated) {
            getStockHisOrders()
        } else {
            setLoading(false)
        }
    }, [isAuthenticated])
    const getStockHisOrders = async () => {
        setLoading(true)
        try {
            const res = await stockHisOrders({
                symbol: '',
                userId: 1,
                pageIndex: 1,
                pageSize: 100000,
            })
            console.log('[ 历史订单 ] >', res)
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

    return (
        <View className={`flex flex-col gap-[16px] pb-[16px]`}>
            <View
                className={`overflow-y-auto max-h-[568px]`}
                style={{
                    scrollbarWidth: 'none',
                }}
            >
                {orderHistoryList.length > 0 ? (
                    <FlatList
                        data={orderHistoryList}
                        renderItem={({ item, index }) => (
                            <View
                                key={index}
                                className="flex flex-col gap-[8px] py-[16px] border-b border-[--color-border-line]"
                            >
                                <HStack className="items-center justify-between ">
                                    <HStack className="items-center gap-2">
                                        <View
                                            className={`w-11 rounded-md h-6 flex-row items-center justify-center ${item.side === 'BUY' ? 'bg-[#3b8356]' : 'bg-[#be3437]'}`}
                                        >
                                            <Text className={`text-[#fff]`}>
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
                                        <Text className="text-[13px] font-[500]">{`${t(
                                            'swaptrade_list_colored_canceled',
                                        )}`}</Text>
                                    ) : item.status == 2 ? (
                                        <Text className="text-[13px] font-[500]">{`${t(
                                            'stonks_filled',
                                        )}`}</Text>
                                    ) : (
                                        <Text className="text-[13px] font-[500]">{`${t(
                                            'commonall_resultpage_tag_failed',
                                        )}`}</Text>
                                    )}
                                </HStack>
                                <HStack className=" items-center justify-between text-[12px]">
                                    <Text className="text-[--color-text-weak]">
                                        <Text>{`${t(
                                            'ok_component_okline_depth_entrust_price',
                                        )}`}</Text>
                                        <Text>(USD)</Text>
                                    </Text>
                                    <Text className="font-[500] text-[--color-text]">
                                        {item.price}
                                    </Text>
                                </HStack>
                                <HStack className=" items-center justify-between text-[12px]">
                                    <View className="text-[--color-text-weak]">
                                        <Text>{t('stonks_filled_quantity')}</Text>
                                        <Text>({item.symbol}.M)</Text>
                                    </View>
                                    <Text>{item.volume}</Text>
                                </HStack>

                                <HStack className=" items-center justify-between text-[12px]">
                                    <View className="text-[--color-text-weak]">
                                        <Text>{`${t('stonks_average_fill_price')}`}</Text>
                                        <Text>(USD)</Text>
                                    </View>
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
                        keyExtractor={(item, index) => index.toString()}
                        showsVerticalScrollIndicator={false}
                        refreshing={loading}
                        onRefresh={() => {
                            getStockHisOrders()
                        }}
                    />
                ) : (
                    <View className="flex h-[325px] flex-col items-center justify-center">
                        <Image
                            source={theme == 'light' ? frameLightPic : frameDarkPic}
                            style={{
                                width: 100,
                                height: 100,
                            }}
                            contentFit="contain"
                        />
                        <Text className="text-[16px] font-medium text-center text-[--color-text]">
                            {t('colisting_list_text_nodata')}
                        </Text>
                    </View>
                )}
            </View>
        </View>
    )
}

export default OrderHistory
