import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { Image } from 'expo-image'

import Icon from '@/components/Icon'
import { getStockhomeAssets, stockMyAcctPos } from '@/api/us-trade'
import { setShowBalance, setLoginOrRegister } from '@/store/slices/userslices'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import { Text, View, Pressable, TouchableOpacity } from 'react-native'
import { HStack, VStack } from '@/components/ui'
import AlignAndroidText from '@/components/AlignAndroidText'
import { Button, ButtonText } from '@/components/ui/button'
import DottedUnderlineText from './DottedUnderlineText'
import homeLogin from '@/assets/images/homeImgs/login.webp'
import { useIsFocused } from '@react-navigation/native'
import { jsTheme } from '@/theme/jstheme'
import AppButton from '@/components/AppButton'
import { formatNumberMany } from '@/utils/utils'
import translations from '@/views/login/components/code-info'

const HomeHead = ({ navigation }) => {
    const dispatch = useDispatch()
    const isFocused = useIsFocused()
    const timerAccectRef = useRef(null) // 定时器引用
    const { t, i18n } = useTranslation()

    const { theme, showBalance, isLoggedIn } = useSelector((state) => state.user)
    const [displayValue, setDisplayValue] = useState('0.00')

    const [currentAmount, setCurrentAmount] = useState({
        daily_change_percent: 0,
        daily_change_amount: 0,
        total_asset: 0,
    })
    const currentLang = i18n.language || 'en'
    const t_local = translations[currentLang] || translations.en
    const goToLogin = () => {
        navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
        })
    }

    useEffect(() => {
        getStockMyAcctPos()

        if (isFocused && !timerAccectRef.current) {
            timerAccectRef.current = setInterval(() => {
                getStockMyAcctPos()
            }, 10000)
        } else if (isFocused && timerAccectRef.current) {
            clearInterval(timerAccectRef.current)
            timerAccectRef.current = setInterval(() => {
                if (isMountedRef.current) {
                    getStockMyAcctPos()
                }
            }, 10000)
        } else if (!isFocused && timerAccectRef.current) {
            clearInterval(timerAccectRef.current)
            timerAccectRef.current = null
        }

        // 获取所有键值对
        // AsyncStorage.getAllKeys().then((keys) => {
        //     AsyncStorage.multiGet(keys).then((stores) => {
        //         console.log('Storage Contents:', stores)
        //     })
        // })
        return () => {
            if (timerAccectRef.current) {
                clearInterval(timerAccectRef.current)
                timerAccectRef.current = null
            }
        }
    }, [isFocused])

    const getStockMyAcctPos = useCallback(async () => {
        const res = await getStockhomeAssets({ days: 7 })
        console.log('[ 我的持仓首页 ] >', res.data)

        if (res.extra.code == 0) {
            // if (res.data?.daily_change_amount == currentAmount?.daily_change_amount && 0 == currentAmount?.daily_change_percent) {
            //     return
            // }
            setCurrentAmount(res.data)
            const dayData = res.data?.asset_snapshots.map((item) => {
                return {
                    day: item.date,
                    highTmp: Number(item.amount),
                }
            })
            setDisplayValue(res.data?.total_asset)
        }
    }, [setCurrentAmount])

    return (
        <VStack className="w-full">
            {!isLoggedIn ? (
                <VStack className="items-center justify-center w-full ">
                    <Image
                        source={homeLogin}
                        style={{
                            width: '100%',
                            height: 212,
                        }}
                        contentFit="contain"
                    />
                    <Text className="text-[--color-text] text-center font-medium text-[26px]">
                        {t_local.stonks_decentralized_rwa_trading}{' '}
                        {/* 欢迎来到Stonks100，登录后开启财富之旅！ */}
                    </Text>
                    <Text className="text-[--color-text] text-center font-medium text-[20px]">
                        {t_local.stonks_quality_assets_flow}
                    </Text>

                    <View className="flex-row items-center justify-between w-full gap-6 mt-8">
                        <Pressable
                            className="h-[44px] flex-1 items-center bg-[--btn-bg-color] justify-center rounded-full"
                            onPress={() => {
                                dispatch(setLoginOrRegister('register'))
                                navigation.navigate('Login')
                            }}
                        >
                            <Text className="text-[14px] font-semibold text-black">
                                {t_local.register}
                            </Text>
                        </Pressable>

                        <Pressable
                            className="h-[44px] flex-1 items-center justify-center rounded-full"
                            onPress={() => {
                                dispatch(setLoginOrRegister('login'))
                                navigation.navigate('Login')
                            }}
                            style={{
                                backgroundColor: theme === 'dark' ? '#383838' : '#F2F2F2',
                            }}
                        >
                            <Text
                                className="text-[14px] font-semibold"
                                style={{
                                    color: theme === 'dark' ? '#fff' : '#000',
                                }}
                            >
                                {t_local.login}
                            </Text>
                        </Pressable>
                    </View>
                </VStack>
            ) : (
                <View style={{ width: '100%', display: 'flex', flexDirection: 'column' }}>
                    <HStack className="items-center w-full mt-4">
                        <AlignAndroidText
                            className="text-[--color-text-weak]"
                            style={{
                                fontSize: 14,
                            }}
                            // fontWeight="medium"
                        >
                            {t('stonks_stock_account_balance')}
                        </AlignAndroidText>
                        <TouchableOpacity
                            onPress={() => {
                                dispatch(setShowBalance(!showBalance))
                            }}
                        >
                            {showBalance ? (
                                <Icon
                                    size={16}
                                    className="ml-2 text-[--color-icon-subtle]"
                                    icon="&#xe6b6;"
                                />
                            ) : (
                                <Icon
                                    size={16}
                                    className="ml-2 text-[--color-icon-subtle]"
                                    icon="&#xe6b7;"
                                />
                            )}
                        </TouchableOpacity>
                    </HStack>
                    {showBalance ? (
                        <Text className="text-[--color-text] text-[32px] font-semibold">
                            ******
                        </Text>
                    ) : (
                        <View className="flex-row items-center justify-between w-full gap-2">
                            <VStack>
                                <Text className="text-[--color-text] text-[32px] font-semibold">
                                    {'$' + formatNumberMany(displayValue)}
                                </Text>

                                <HStack className="items-center w-full gap-2 ">
                                    <DottedUnderlineText dotColor={jsTheme[theme].colorText}>
                                        {t('today_earnings')}
                                    </DottedUnderlineText>
                                    <Text
                                        className={`${
                                            Number(currentAmount?.daily_change_amount) < 0
                                                ? 'text-[--color-text-down-rn]'
                                                : Number(currentAmount?.daily_change_amount) > 0
                                                  ? 'text-[--color-text-up-rn]'
                                                  : 'text-[--color-text-weak]'
                                        }`}
                                    >
                                        {(Number(currentAmount?.daily_change_amount) || 0) < 0
                                            ? '-$' +
                                              Math.abs(
                                                  Number(currentAmount?.daily_change_amount) || 0,
                                              )
                                            : Number(currentAmount?.daily_change_amount) > 0
                                              ? '+$' +
                                                (Number(currentAmount?.daily_change_amount) || 0)
                                              : '$' + Number(currentAmount?.daily_change_amount)}
                                    </Text>
                                    <Text
                                        className={` mr-[8px]  ${
                                            Number(currentAmount?.daily_change_percent) < 0
                                                ? 'text-[--color-text-down-rn]'
                                                : Number(currentAmount?.daily_change_percent) > 0
                                                  ? 'text-[--color-text-up-rn]'
                                                  : 'text-[--color-text-weak]'
                                        }`}
                                    >
                                        ({(Number(currentAmount?.daily_change_percent) || 0) + '%'})
                                    </Text>
                                </HStack>
                            </VStack>
                            <HStack className="items-center">
                                <TouchableOpacity className="px-4 flex-row bg-[#BCFF2F] text-[#000000] py-2 rounded-md">
                                    <AlignAndroidText fontWeight="medium" className="text-[12px]">
                                        {t('commonall_column_tab_receive')}
                                    </AlignAndroidText>
                                </TouchableOpacity>
                            </HStack>
                        </View>
                    )}
                </View>
            )}
        </VStack>
    )
}
export default HomeHead
