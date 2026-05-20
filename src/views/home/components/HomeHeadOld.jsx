import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { Image } from 'expo-image'
import Animated, {
    useSharedValue,
    useAnimatedReaction,
    useAnimatedScrollHandler,
    useAnimatedRef,
    scrollTo,
    runOnJS,
    useDerivedValue,
} from 'react-native-reanimated'
import Icon from '@/components/Icon'
import { getStockhomeAssets, stockMyAcctPos } from '@/api/us-trade'
import { setShowBalance, setLoginOrRegister } from '@/store/slices/userslices'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Dimensions,
} from 'react-native'
import { HStack, VStack } from '@/components/ui'
import { CartesianChart, Line, useChartPressState } from 'victory-native'
import { Circle } from '@shopify/react-native-skia'
import AlignAndroidText from '@/components/AlignAndroidText'
import AppButton from '@/components/AppButton'
import DottedUnderlineText from './DottedUnderlineText'
// import homeLogin from '@/assets/images/homeImgs/homeLogin.png'
import { useIsFocused } from '@react-navigation/native'
import { jsTheme } from '@/theme/jstheme'

const HomeHead = ({ navigation }) => {
    const dispatch = useDispatch()
    const { t } = useTranslation()
    const isFocused = useIsFocused()
    const timerAccectRef = useRef(null) // 定时器引用

    const [loading, setLoading] = useState(false)
    const { theme, showBalance, isLoggedIn } = useSelector((state) => state.user)
    const { state, isActive } = useChartPressState({ x: 0, y: { highTmp: 0 } })
    const [displayValue, setDisplayValue] = useState('0.00')

    const [charData, setCharData] = useState([])
    const [currentAmount, setCurrentAmount] = useState({
        daily_change_percent: 0,
        daily_change_amount: 0,
        total_asset: 0,
    })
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
            setCharData(dayData)
            setDisplayValue(res.data?.total_asset)
        }
    }, [setCurrentAmount])

    useAnimatedReaction(
        () => state.y.highTmp.value.value,
        (currentValue) => {
            if (isActive) {
                runOnJS(setDisplayValue)(currentValue.toFixed(2))
            }
        },
        [isActive],
    )
    return (
        <VStack className="w-full">
            {!isLoggedIn ? (
                <VStack className="items-center justify-center w-full ">
                    {/* <Image
                        source={homeLogin}
                        style={{
                            width: 160,
                            height: 160,
                        }}
                        contentFit="contain"
                    /> */}
                    <Text className="text-[--color-text] text-center font-medium text-[14px]">
                        {t('sign_in_title')}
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
                            {t('commonall_modal_btn_sign_in')}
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
                            {t('commonall_modal_btn_log_in')}
                        </AppButton>
                    </View>
                </VStack>
            ) : (
                <View style={{ width: '100%', display: 'flex', flexDirection: 'column' }}>
                    <HStack className="items-center w-full gap-2 mt-4 mb-2">
                        <Text
                            className="text-[--color-text-weak]"
                            style={{
                                fontSize: 14,
                            }}
                            // fontWeight="medium"
                        >
                            {t('stonks_stock_account_balance')}
                        </Text>
                        <TouchableOpacity
                            onPress={() => {
                                dispatch(setShowBalance(!showBalance))
                            }}
                        >
                            <Icon
                                size={20}
                                style={{
                                    transform: [
                                        {
                                            rotateZ: showBalance ? `-90deg` : '90deg',
                                        }, // X轴旋转
                                    ],
                                }}
                                className=" text-[--color-text-weak]"
                                icon="&#xe657;"
                            />
                        </TouchableOpacity>
                    </HStack>
                    {showBalance ? (
                        <Text className="text-[--color-text] text-[32px] font-semibold">
                            ******
                        </Text>
                    ) : (
                        <View className="flex-row items-center justify-between w-full gap-2">
                            <View
                                style={{
                                    flex: 1,
                                    marginVertical: 8,
                                    display: 'flex',
                                    flexDirection: 'column',
                                }}
                            >
                                <Text className="text-[--color-text] text-[32px] font-semibold">
                                    {'$' + (displayValue || 0)}
                                </Text>

                                <VStack className="items-start w-full gap-1">
                                    <DottedUnderlineText dotColor={jsTheme[theme].colorText}>
                                        {t('today_earnings')}
                                    </DottedUnderlineText>
                                    <HStack className="items-start w-full gap-2">
                                        <Text
                                            className={`${
                                                Number(currentAmount?.daily_change_amount) < 0
                                                    ? 'text-[--color-text-down]'
                                                    : Number(currentAmount?.daily_change_amount) > 0
                                                      ? 'text-[--color-text-up]'
                                                      : 'text-[--color-text-weak]'
                                            }`}
                                        >
                                            {(Number(currentAmount?.daily_change_amount) || 0) < 0
                                                ? '-$' +
                                                  Math.abs(
                                                      Number(currentAmount?.daily_change_amount) ||
                                                          0,
                                                  )
                                                : Number(currentAmount?.daily_change_amount) > 0
                                                  ? '+$' +
                                                    (Number(currentAmount?.daily_change_amount) ||
                                                        0)
                                                  : '$' +
                                                    Number(currentAmount?.daily_change_amount)}
                                        </Text>
                                        <Text
                                            className={` mr-[8px]  ${
                                                Number(currentAmount?.daily_change_percent) < 0
                                                    ? 'text-[--color-text-down]'
                                                    : Number(currentAmount?.daily_change_percent) >
                                                        0
                                                      ? 'text-[--color-text-up]'
                                                      : 'text-[--color-text-weak]'
                                            }`}
                                        >
                                            (
                                            {(Number(currentAmount?.daily_change_percent) || 0) +
                                                '%'}
                                            )
                                        </Text>
                                    </HStack>
                                </VStack>
                            </View>
                            <View style={{ width: '46%' }}>
                                <CartesianChart
                                    data={charData}
                                    xKey="day"
                                    yKeys={['highTmp']}
                                    axisOptions={{
                                        lineColor: 'transparent',
                                        tickCount: 0,
                                    }}
                                    chartPressState={state}
                                    frame={{
                                        lineWidth: 0,
                                        strokeColor: 'transparent',
                                    }}
                                    domainPadding={5}
                                >
                                    {({ points }) => (
                                        <>
                                            <Line
                                                points={points.highTmp}
                                                color="#EB4B6D"
                                                strokeWidth={2}
                                                animate={{
                                                    type: 'timing',
                                                    duration: 300,
                                                }}
                                            />
                                            {isActive && (
                                                <Circle
                                                    cx={state.x.position}
                                                    cy={state.y.highTmp.position}
                                                    r={3}
                                                    color="#EB4B6D"
                                                    opacity={0.8}
                                                />
                                            )}
                                        </>
                                    )}
                                </CartesianChart>
                            </View>
                        </View>
                    )}
                </View>
            )}
        </VStack>
    )
}
export default HomeHead
