import React, { useLayoutEffect, useState, useEffect, useCallback } from 'react'
import { View, TouchableOpacity, Image, ScrollView, ActivityIndicator } from 'react-native'
import AppText from '@/components/AppText'
import { BackIcon, HistoryIcon, LogoIcon } from '@/assets/icon'
import { useTranslation } from 'react-i18next'
import { stockMyAcctPos } from '@/api/us-trade'
import { useSelector } from 'react-redux'
import { proportStyles } from '@/styles/proportStyles'
import { jsTheme } from '@/theme/jstheme'
import { truncateDecimalTrimZero, formatNumberWithCommasFixed2 } from '@/utils/utils'

export default function SelectAssetScreen({ route, navigation }) {
    const { theme } = useSelector((state) => state.user)
    const fillColor = theme === 'light' ? '#ffffff' : '#000000'
    const { type, accountType } = route.params ?? {}
    const { t } = useTranslation()
    const [options, setOptions] = useState(
        type === 'send'
            ? []
            : [
                  {
                      name: 'USDT',
                      subtitle: 'Tether',
                      logo: require('@/assets/images/chain-logo/USDT.png'),
                  },
              ],
    )
    const [loading, setLoading] = useState(type === 'send')

    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <TouchableOpacity
                    onPress={() => {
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
                        ...proportStyles.pt5,
                        ...proportStyles.pl8,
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
                    subtitle: 'USDC Coin',
                    logo: require('@/assets/images/chain-logo/USDC.png'),
                },
                // {
                //     name: 'USDG',
                //     subtitle: 'Global Dollar',
                //     logo: require('@/assets/images/chain-logo/USDG.png'),
                // },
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
                setLoading(false)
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
                    className="flex-row items-center"
                    style={[proportStyles.gap12, proportStyles.mb24]}
                >
                    <Image source={item.logo} style={styles.assetIcon} />
                    <View className="flex-col" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[500]"
                            style={proportStyles.fs16}
                        >
                            {item.name}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs12}
                        >
                            {item.subtitle}
                        </AppText>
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
                            params: { ...item, accountType },
                        })
                    }
                    key={`slect-asset-${index}`}
                    className="flex-row items-center"
                    style={[proportStyles.gap12, proportStyles.mb24]}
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
                            <LogoIcon size={proportStyles.w18.width} fill={fillColor} />
                        </View>
                    )}
                    <View className="flex-row items-center justify-between flex-1">
                        <View className="flex-col items-center">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[500]"
                                style={proportStyles.fs16}
                            >
                                {item.name}
                            </AppText>
                            {item.subtitle && (
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text-subtle] font-[400]"
                                    style={proportStyles.fs12}
                                >
                                    {item.subtitle}
                                </AppText>
                            )}
                        </View>
                        <View className="flex-col items-end justify-center">
                            {item.balance && (
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text] font-[500]"
                                    style={[proportStyles.fs14, { textAlign: 'right' }]}
                                    useFontForAllLanguages
                                >
                                    $
                                    {formatNumberWithCommasFixed2(
                                        Number(item.price) * Number(item.balance),
                                        '0.00',
                                    )}
                                </AppText>
                            )}

                            {item.price && (
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text-weak] font-[400]"
                                    style={[proportStyles.fs12, { textAlign: 'right' }]}
                                    useFontForAllLanguages
                                >
                                    {'$' + formatNumberWithCommasFixed2(item.price, '0.00')}
                                </AppText>
                            )}
                        </View>
                    </View>
                </TouchableOpacity>
            ))
        }
    }, [])

    if (loading) {
        return (
            <View className="items-center justify-center flex-1">
                <ActivityIndicator color={jsTheme[theme].colorTextSubtle} />
            </View>
        )
    }

    return (
        <ScrollView style={[proportStyles.mt10, proportStyles.pb20, proportStyles.ph20]}>
            {renderItems(type, options)}
        </ScrollView>
    )
}

const styles = {
    assetIcon: {
        ...proportStyles.w30,
        ...proportStyles.h30,
        borderRadius: 9999,
    },
}
