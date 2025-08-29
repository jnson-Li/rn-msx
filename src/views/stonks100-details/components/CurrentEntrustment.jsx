import React from 'react'
import { View, Text, TouchableOpacity, FlatList } from 'react-native'
import { useState, useRef, useEffect, useContext } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import { useCountDown } from '@/hooks/useCountDown'
import { Image } from 'expo-image'
import { stockHisOrders, stockLimitOrders, stockCancel } from '@/api/us-trade.js'
import { useTranslation } from 'react-i18next'
import { AlertContext } from '@/layout/AlertContext'
import { getFormatTimeStr } from '@/utils/data.js'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { useSelector, useDispatch } from 'react-redux'
import { useIsFocused } from '@react-navigation/native'
import { setStonkTransactionChangeStore } from '@/store/slices/homeslices'
const CurrentEntrustment = ({ times }) => {
    const { t, i18n } = useTranslation()
    const [currentOrderList, setCurrentOrderList] = useState([])
    const { showAlert } = useContext(AlertContext)
    const [isAuthenticated, setisAuthenticated] = useState(true)
    const [loading, setLoading] = useState(false)
    const theme = useSelector((state) => state.user.theme)
    const dispatch = useDispatch()
    const { stonkTransactionChanges } = useSelector((state) => state.home)

    useEffect(() => {
        if (isAuthenticated) {
            getStockLimitOrders()
        }
    }, [isAuthenticated, stonkTransactionChanges])

    const getStockLimitOrders = async () => {
        setLoading(true)
        try {
            const res = await stockLimitOrders({
                symbol: '',
                userId: 1,
            })
            console.log('[ 当前委托 ] >', res)
            if (res && res.extra.code == 0) {
                setCurrentOrderList(res.data)
            }
        } catch (error) {
            console.error('[ getStockLimitOrders-error ] >', error)
        } finally {
            setLoading(false)
        }
    }

    const handleCancelOrder = async (item) => {
        const res = await stockCancel({
            userId: 1,
            orderId: item.id,
        })
        if (res.extra.code == 0) {
            dispatch(setStonkTransactionChangeStore(stonkTransactionChanges + 1))
            showAlert(t('swaptrade_orders_text_details_canceled'))
        } else {
            showAlert(res.msg, { type: 'error' })
        }
    }
    return (
        <View className="flex-1">
            <View>
                {currentOrderList.length > 0 ? (
                    <FlatList
                        data={currentOrderList}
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
                                    <TouchableOpacity
                                        className="bg-[--color-background-primary100] px-2 rounded-md h-6 flex-row items-center justify-center "
                                        onPress={() => handleCancelOrder(item)}
                                    >
                                        <Text className="text-[12px] text-[--color-text] font-[500]">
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
                                    <Text className="font-[500] text-[--color-text]">
                                        {item.price}
                                    </Text>
                                </HStack>
                                <HStack className=" items-center justify-between text-[12px]">
                                    <HStack className="text-[--color-text-weak]">
                                        <Text className="text-[--color-text-weak]">
                                            {t(
                                                'ok_component_okline_onchart_tooltip_order_quantity',
                                            )}
                                        </Text>
                                        <Text className="text-[--color-text-weak]">
                                            ({item.symbol}.M)
                                        </Text>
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
                        keyExtractor={(item, index) => index.toString()}
                        showsVerticalScrollIndicator={false}
                        refreshing={loading}
                        onRefresh={() => {
                            getStockLimitOrders()
                        }}
                    />
                ) : (
                    <View className="flex-col items-center justify-center">
                        <Image
                            source={theme == 'light' ? frameLightPic : frameDarkPic}
                            style={{
                                width: 200,
                                height: 200,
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

export default CurrentEntrustment
