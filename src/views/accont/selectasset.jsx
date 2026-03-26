import React, { useLayoutEffect, useState, useEffect, useCallback } from 'react'
import { View, Text, TouchableOpacity, Image, ScrollView } from 'react-native'
import { BackIcon, HistoryIcon, LogoIcon } from '@/assets/icon'
import { useTranslation } from 'react-i18next'
import { stockMyAcctPos } from '@/api/us-trade'
import { useSelector } from 'react-redux'
import { truncateDecimalTrimZero } from '@/utils/utils'
import { scale, verticalScale } from '@/utils/size-matters'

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
                        paddingTop: verticalScale(5),
                        paddingLeft: scale(8),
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
    }, [type])

    useEffect(() => {
        if (type !== 'send') return

        const fetchData = async () => {
            try {
                const stockData = await stockMyAcctPos({ symbol: '', userId: 1 })

                if (!Array.isArray(stockData.data.items)) {
                    setOptions([
                        {
                            name: 'USDT',
                            subtitle: 'Tether',
                            logo: usdtLogo,
                            balance: 0,
                            price: 1,
                        },
                    ])
                    return null
                }
                const formattedOptions = stockData.data.items
                    .map((item) => ({
                        ...item,
                        name: item.symbol,
                        subtitle: item.name,
                        balance: truncateDecimalTrimZero(item.balance, 2),
                        price: item.price,
                    }))
                    // USDT 优先排序
                    .sort((a, b) => (a.symbol === 'USDT' ? -1 : b.symbol === 'USDT' ? 1 : 0))
                let newOptions = formattedOptions.slice(0, 1) || [] // 紧急需求，去掉RWA提现
                setOptions(newOptions || [])
            } catch (error) {
                message.error(error.message || 'Error fetching data')
            } finally {
            }
        }
        fetchData()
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
                    <Image source={item.logo} style={styles.assetIcon} />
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
                            style={styles.assetIcon}
                        />
                    ) : (
                        <View
                            className="bg-[--color-text] justify-center items-center"
                            style={styles.assetIcon}
                        >
                            <LogoIcon size={scale(18)} fill={fillColor} />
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
                                    {truncateDecimalTrimZero(
                                        Number(item.price) * Number(item.balance),
                                        2,
                                    ) ?? '0'}{' '}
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

const styles = {
    assetIcon: {
        width: scale(30),
        height: scale(30),
        borderRadius: scale(999),
    },
}
