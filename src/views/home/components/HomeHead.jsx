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
import DottedUnderlineText from './DottedUnderlineTextNew'
import homeLogin from '@/assets/images/homeImgs/login.webp'
import homeLogin_ligth from '@/assets/images/homeImgs/login_ligth.png'
import { useIsFocused } from '@react-navigation/native'
import { jsTheme } from '@/theme/jstheme'
import AppButton from '@/components/AppButton'
import { formatNumberMany } from '@/utils/utils'
import translations from '@/views/login/components/code-info'
import DailyProfitSheet from './DailyProfitSheet'

const HomeHead = ({ navigation }) => {
    const dispatch = useDispatch()
    const isFocused = useIsFocused()
    const timerAccectRef = useRef(null) // 定时器引用
    const { t, i18n } = useTranslation()

    const { theme, showBalance, isLoggedIn } = useSelector((state) => state.user)
    const [displayValue, setDisplayValue] = useState('0.00')
    const [visible, setVisible] = useState(false)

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
        if (!isLoggedIn) {
            return
        }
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
    }, [isFocused, isLoggedIn])

    const getStockMyAcctPos = useCallback(async () => {
        const res = await getStockhomeAssets({ days: 7 })
        // console.log('[ 我的持仓首页 ] >', res.data)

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
                        source={theme === 'light' ? homeLogin_ligth : homeLogin}
                        style={{
                            width: '100%',
                            height: 212,
                        }}
                        contentFit="contain"
                    />
                    <Text
                        className="text-[--color-text] text-center  text-[26px]"
                        style={{ fontFamily: i18n.language == 'en' ? 'TestMartinaPlantijn' : '' }}
                    >
                        {t_local.stonks_decentralized_rwa_trading}
                    </Text>
                    <Text
                        className="text-[--color-text] text-center font-medium text-[20px]"
                        style={{ fontFamily: i18n.language == 'en' ? 'TestMartinaPlantijn' : '' }}
                    >
                        {t_local.stonks_quality_assets_flow}
                    </Text>

                    <View className="flex-row items-center justify-between w-full gap-6 mt-8">
                        <AppButton
                            className="h-[44px] flex-1 rounded-full"
                            textClassName="text-[14px]"
                            onPress={() => {
                                dispatch(setLoginOrRegister('register'))
                                navigation.navigate('Login')
                            }}
                            type="primary"
                        >
                            {t_local.register}
                        </AppButton>
                        <AppButton
                            className="h-[44px] flex-1 rounded-full"
                            textClassName="text-[14px]"
                            onPress={() => {
                                dispatch(setLoginOrRegister('login'))
                                navigation.navigate('Login')
                            }}
                            type="gray"
                        >
                            {t_local.login}
                        </AppButton>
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

                                <TouchableOpacity
                                    className="flex-row items-center w-full gap-2 "
                                    // onPress={() => setVisible(true)}
                                >
                                    <DottedUnderlineText dotColor={jsTheme[theme].colorText}>
                                        {t('today_earnings')}
                                    </DottedUnderlineText>
                                    <Text
                                        className={`${
                                            Number(currentAmount?.daily_change_amount) < 0
                                                ? 'text-[#FF5000]'
                                                : Number(currentAmount?.daily_change_amount) > 0
                                                  ? 'text-[#00C805]'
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
                                                ? 'text-[#FF5000]'
                                                : Number(currentAmount?.daily_change_percent) > 0
                                                  ? 'text-[#00C805]'
                                                  : 'text-[--color-text-weak]'
                                        }`}
                                    >
                                        ({(Number(currentAmount?.daily_change_percent) || 0) + '%'})
                                    </Text>
                                </TouchableOpacity>
                            </VStack>
                            <HStack className="items-center">
                                <TouchableOpacity
                                    className="px-4 flex-row bg-[#BCFF2F] text-[#000000] py-2 rounded-md"
                                    onPress={() =>
                                        navigation.navigate('BottomTabs', {
                                            screen: 'AccontPage',
                                        })
                                    }
                                >
                                    <AlignAndroidText fontWeight="medium" className="text-[12px]">
                                        {t('commonall_column_tab_receive')}
                                    </AlignAndroidText>
                                </TouchableOpacity>
                            </HStack>
                        </View>
                    )}
                </View>
            )}
            <DailyProfitSheet
                isOpen={visible}
                onClose={() => setVisible(false)}
                startAsset="$12,211.91"
                startTime="2026/03/18 00:00(UTC+0)"
                endAsset="$12,211.87"
                endTime="2026/03/18 16:25(UTC+0)"
                netInflowAsset="$56.91"
                depositAmount="$12.91"
                withdrawAmount="-$12.91"
                otherAmount="$56.91"
                todayProfit="-$0.04"
            />
        </VStack>
    )
}
export default HomeHead
