import React, { useLayoutEffect, useState, useEffect, useCallback } from 'react'
import { View, Text, TouchableOpacity, Image, ScrollView } from 'react-native'
import { BackIcon, HistoryIcon, LogoIcon } from '@/assets/icon'
import { useTranslation } from 'react-i18next'
import { stockMyAcctPos } from '@/api/us-trade'
import { useSelector } from 'react-redux'
export default function SelectAssetScreen({ route, navigation }) {
    const fillColor = useSelector((state) => (state.user.theme === 'light' ? '#ffffff' : '#000000'))
    const { type } = route.params
    const { t } = useTranslation()
    const [options, setOptions] = useState([
        {
            name: 'USDT',
            subtitle: 'Tether',
            logo: require('@/assets/images/chain-logo/USDT.png'),
        },
    ])

    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <TouchableOpacity
                    onPress={() => {
                        console.log('type', type)
                        // navigation.navigate('HistoryPop', {
                        //   name: t('stonks_receive_history'),
                        //   type, // send:充币记录  receive:提币记录
                        // })
                        if (type === 'receive') {
                            navigation.navigate('RechargeRecord')
                        }
                        if (type === 'send') {
                            navigation.navigate('WithdrawalRecord')
                        }
                    }}
                    style={{
                        paddingTop: 5,
                        paddingLeft: 8,
                        justifyContent: 'center',
                        alignItems: 'center',
                        // backgroundColor: 'red'
                    }}
                >
                    <HistoryIcon />
                </TouchableOpacity>
            ),
        })
    }, [navigation, type])

    useEffect(() => {
        if (type === 'receive') {
            setOptions((prev) => [
                ...prev,
                {
                    name: 'USDC',
                    subtitle: 'USD Coin',
                    logo: require('@/assets/images/chain-logo/USDC.png'),
                },
            ])
        }
        if (type === 'send') {
            stockMyAcctPos({
                symbol: '',
                userId: 1,
            })
                .then((res) => {
                    console.log('res.data.items.map', res.data.items)
                    if (!Array.isArray(res.data.items)) {
                        return null
                    } else {
                        setOptions((prev) => [
                            // {
                            //   name: 'USDT',
                            //   subtitle: 'Tether',
                            //   logo: require('@/assets/images/chain-logo/USDT.png'),
                            // },
                            ...res.data.items.map((item) => ({
                                name: item.symbol,
                                subtitle: item.name,
                                balance: item.balance,
                                price: item.price,
                            })),
                        ])
                    }
                })
                .catch((err) => {})
        }
    }, [type])

    const renderItems = useCallback((type, options) => {
        if (type === 'receive') {
            return options.map((item, index) => (
                <TouchableOpacity
                    onPress={() =>
                        navigation.navigate({
                            name: 'selectNetworkScreen',
                            params: {
                                name: item.name,
                            },
                        })
                    }
                    key={`slect-asset-${index}`}
                    className="flex-row items-center gap-3 mb-6"
                >
                    <Image source={item.logo} className="w-[30px] h-[30px] rounded-full" />
                    <View className="flex-col gap-1">
                        <Text className="text-[--color-text] text-[16px] font-[500]">
                            {item.name}
                        </Text>
                        <Text className="text-[--color-text-subtle] text-[12px] font-[400]">
                            {item.subtitle}
                        </Text>
                    </View>
                </TouchableOpacity>
            ))
        }

        if (type === 'send') {
            return options.map((item, index) => (
                <TouchableOpacity
                    onPress={() =>
                        navigation.navigate({
                            name: 'withdrawalScreen',
                            params: item,
                        })
                    }
                    key={`slect-asset-${index}`}
                    className="flex-row items-center gap-3 mb-6"
                >
                    {item.name === 'USDT' ? (
                        <Image
                            source={require('@/assets/images/chain-logo/USDT.png')}
                            className="w-[30px] h-[30px] rounded-full"
                        />
                    ) : (
                        <View className="w-[30px] h-[30px] rounded-full bg-[--color-text] justify-center items-center">
                            <LogoIcon size={18} fill={fillColor} />
                        </View>
                    )}
                    <View className="flex-row items-center justify-between flex-1">
                        <View className="flex-col items-center">
                            <Text className="text-[--color-text] text-[16px] font-[500]">
                                {item.name}
                            </Text>
                            {item.subtitle && (
                                <Text className="text-[--color-text-subtle] text-[12px] font-[400]">
                                    {item.subtitle}
                                </Text>
                            )}
                        </View>
                        <View className="flex-col items-end justify-center">
                            {item.balance && (
                                <Text className="text-[--color-text] text-[14px] font-[500]">
                                    {item.balance}
                                </Text>
                            )}

                            {item.price && (
                                <Text className="text-[--color-text-weak] text-[12px] font-[400]">
                                    {'$' + item.price}
                                </Text>
                            )}
                        </View>
                    </View>
                </TouchableOpacity>
            ))
        }
    }, [])

    return <ScrollView className="px-3">{renderItems(type, options)}</ScrollView>
}
