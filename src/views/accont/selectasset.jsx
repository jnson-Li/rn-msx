import React, { useLayoutEffect, useState, useEffect, useCallback, useRef } from 'react'
import {
    View,
    TouchableOpacity,
    Image,
    ScrollView,
    ActivityIndicator,
    Pressable,
} from 'react-native'
import AppText from '@/components/AppText'
import { HistoryIcon, LogoIcon } from '@/assets/icon'
import { useTranslation } from 'react-i18next'
import { stockMyAcctPos } from '@/api/us-trade'
import { useSelector } from 'react-redux'
import { proportStyles } from '@/styles/proportStyles'
import { jsTheme } from '@/theme/jstheme'
import { truncateDecimalTrimZero, formatNumberWithCommasFixed2 } from '@/utils/utils'
import { useToast } from '@/hooks/useToast'
import { useIsFocused } from '@react-navigation/native'
import {
    Actionsheet,
    ActionsheetBackdrop,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet'

const withdrawOptions = [
    {
        titleKey: 'asset_selector_withdraw_internal_transfer',
        descriptionKey: 'asset_selector_withdraw_internal_transfer_desc',
        routeName: 'InternalTransfer',
    },
    {
        titleKey: 'asset_selector_withdraw_onchain',
        descriptionKey: 'asset_selector_withdraw_onchain_desc',
        routeName: 'withdrawalScreen',
    },
]

/** 链上提现白名单：仅 USDT / UC，排除 RWA */
const WITHDRAWABLE_SYMBOLS = ['USDT', 'MSX', 'UC']
const WITHDRAWABLE_FALLBACKS = [
    {
        name: 'USDT',
        subtitle: 'Tether',
        logo: require('@/assets/images/chain-logo/USDT.png'),
        balance: 0,
        price: 1,
        symbol: 'USDT',
    },
    {
        name: 'MSX',
        subtitle: '',
        logo: require('@/assets/images/chain-logo/iconbg.png'),
        balance: 0,
        price: 0,
        symbol: 'MSX',
    },
    {
        name: 'UC',
        subtitle: 'UC',
        logo: require('@/assets/images/chain-logo/UC.jpg'),
        balance: 0,
        price: 0,
        symbol: 'UC',
    },
]
const SEND_ASSET_LOGOS = {
    USDT: require('@/assets/images/chain-logo/USDT.png'),
    MSX: require('@/assets/images/chain-logo/iconbg.png'),
    UC: require('@/assets/images/chain-logo/UC.jpg'),
}

export default function SelectAssetScreen({ route, navigation }) {
    const { theme } = useSelector((state) => state.user)
    const fillColor = theme === 'light' ? '#ffffff' : '#000000'
    const { type, accountType } = route.params ?? {}
    const { t } = useTranslation()
    const toast = useToast()
    const toastRef = useRef(toast)
    toastRef.current = toast
    const isFocused = useIsFocused()
    const [showWithdrawMethod, setShowWithdrawMethod] = useState(false)
    const [selectedWithdrawAsset, setSelectedWithdrawAsset] = useState(null)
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
                {
                    name: 'UC',
                    subtitle: 'UC',
                    logo: require('@/assets/images/chain-logo/UC.jpg'),
                },
            ])
        }
    }, [type])

    useEffect(() => {
        if (type !== 'send' || !isFocused) return

        let cancelled = false
        let inFlight = false

        const fetchData = async (isInitial) => {
            if (inFlight) return
            inFlight = true
            try {
                const stockData = await stockMyAcctPos({ symbol: '', userId: 1 })
                if (cancelled) return

                if (!Array.isArray(stockData.data.items)) {
                    setOptions(WITHDRAWABLE_FALLBACKS)
                    return null
                }
                const formattedBySymbol = new Map(
                    stockData.data.items
                        .filter((item) => WITHDRAWABLE_SYMBOLS.includes(item.symbol))
                        .map((item) => [
                            item.symbol,
                            {
                                ...item,
                                name: item.symbol,
                                subtitle: item.name,
                                balance: truncateDecimalTrimZero(item.balance, 2),
                                price: item.price,
                            },
                        ]),
                )
                // USDT、UC 均可提现；接口缺项时用兜底，RWA 仍不展示
                const newOptions = WITHDRAWABLE_SYMBOLS.map(
                    (symbol) =>
                        formattedBySymbol.get(symbol) ||
                        WITHDRAWABLE_FALLBACKS.find((item) => item.symbol === symbol),
                )
                setOptions(newOptions)
            } catch (error) {
                // 轮询失败静默重试，避免每 3 秒弹一次错误提示
                if (cancelled || !isInitial) return
                toastRef.current?.show({
                    message: error?.message || error?.msg || 'Error fetching data',
                    type: 'error',
                    duration: 2000,
                })
            } finally {
                inFlight = false
                if (!cancelled && isInitial) setLoading(false)
            }
        }

        fetchData(true)
        const timer = setInterval(() => fetchData(false), 3000)

        return () => {
            cancelled = true
            clearInterval(timer)
        }
    }, [type, isFocused])

    const closeWithdrawMethod = useCallback(() => {
        setShowWithdrawMethod(false)
    }, [])

    const openWithdrawMethod = useCallback(
        (item) => {
            setSelectedWithdrawAsset({ ...item, accountType })
            setShowWithdrawMethod(true)
        },
        [accountType],
    )

    const handleWithdrawOptionPress = useCallback(
        (option) => {
            const params = { ...selectedWithdrawAsset, accountType }
            setShowWithdrawMethod(false)
            requestAnimationFrame(() => {
                navigation.navigate({
                    name: option.routeName,
                    params,
                })
            })
        },
        [accountType, navigation, selectedWithdrawAsset],
    )

    const handleSendAssetPress = useCallback(
        (item) => {
            // UC 不支持内部转账，直接进链上提现
            if (item.name === 'UC') {
                navigation.navigate({
                    name: 'withdrawalScreen',
                    params: { ...item, accountType },
                })
                return
            }
            // MSX 不支持链上提现，直接进内部转账
            if (item.name === 'MSX') {
                navigation.navigate({
                    name: 'InternalTransfer',
                    params: { ...item, accountType },
                })
                return
            }
            openWithdrawMethod(item)
        },
        [accountType, navigation, openWithdrawMethod],
    )

    const renderItems = useCallback(
        (currentType, currentOptions) => {
            if (currentType === 'receive') {
                return currentOptions.map((item, index) => (
                    <TouchableOpacity
                        onPress={() =>
                            navigation.navigate({
                                name: 'selectNetworkScreen',
                                params: {
                                    name: item.name,
                                    accountType,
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

            if (currentType === 'send') {
                return currentOptions.map((item, index) => (
                    <TouchableOpacity
                        onPress={() => handleSendAssetPress(item)}
                        key={`slect-asset-${index}`}
                        className="flex-row items-center"
                        style={[proportStyles.gap12, proportStyles.mb24]}
                    >
                        {SEND_ASSET_LOGOS[item.name] ? (
                            <Image source={SEND_ASSET_LOGOS[item.name]} style={styles.assetIcon} />
                        ) : item.icons || (typeof item.logo === 'string' && item.logo) ? (
                            <Image
                                source={{ uri: item.icons || item.logo }}
                                style={styles.assetIcon}
                            />
                        ) : item.logo ? (
                            <Image source={item.logo} style={styles.assetIcon} />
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
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text] font-[500]"
                                    style={[proportStyles.fs14, { textAlign: 'right' }]}
                                    useFontForAllLanguages
                                >
                                    $
                                    {
                                        formatNumberWithCommasFixed2(item.amtTotal, '0.00', 2)
                                    }
                                </AppText>
                                
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text-weak] font-[400]"
                                    style={[proportStyles.fs12, { textAlign: 'right' }]}
                                    useFontForAllLanguages
                                >   
                                    $
                                    {formatNumberWithCommasFixed2(item.price, '0.00')}
                                </AppText>
                            </View>
                        </View>
                    </TouchableOpacity>
                ))
            }
        },
        [fillColor, navigation, handleSendAssetPress],
    )

    if (loading) {
        return (
            <View className="items-center justify-center flex-1">
                <ActivityIndicator color={jsTheme[theme].colorTextSubtle} />
            </View>
        )
    }

    return (
        <>
            <ScrollView style={[proportStyles.mt10, proportStyles.pb20, proportStyles.ph20]}>
                {renderItems(type, options)}
            </ScrollView>

            <Actionsheet isOpen={showWithdrawMethod} onClose={closeWithdrawMethod}>
                <ActionsheetBackdrop className="bg-black/50" />
                <ActionsheetContent
                    className="border-0 bg-[--color-background-window]"
                    style={{ backgroundColor: jsTheme[theme].colorBackgroundWindow }}
                >
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator
                            className="w-10 mb-4 bg-[--color-icon-weak]"
                            style={{ backgroundColor: jsTheme[theme].colorIconWeak }}
                        />
                    </ActionsheetDragIndicatorWrapper>
                    <View
                        className="w-full flex-col"
                        style={[proportStyles.gap24, proportStyles.pb24]}
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-center text-[--color-text] font-[500]"
                            style={proportStyles.fs16}
                        >
                            {t('asset_selector_withdraw_method_title')}
                        </AppText>
                        <View className="flex-col" style={proportStyles.gap20}>
                            {withdrawOptions.map((option) => (
                                <Pressable
                                    key={option.routeName}
                                    className="border border-[--color-border-line]"
                                    style={[proportStyles.p14, proportStyles.br8]}
                                    onPress={() => handleWithdrawOptionPress(option)}
                                >
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[--color-text] font-[500]"
                                        style={[proportStyles.fs14, proportStyles.mb8]}
                                    >
                                        {t(option.titleKey)}
                                    </AppText>
                                    <AppText
                                        fontFamily="regular"
                                        className="text-[--color-text-subtle-weak] font-[400]"
                                        style={proportStyles.fs12}
                                    >
                                        {t(option.descriptionKey)}
                                    </AppText>
                                </Pressable>
                            ))}
                        </View>
                    </View>
                </ActionsheetContent>
            </Actionsheet>
        </>
    )
}

const styles = {
    assetIcon: {
        ...proportStyles.w30,
        ...proportStyles.h30,
        borderRadius: 9999,
    },
}
