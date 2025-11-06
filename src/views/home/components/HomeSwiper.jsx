import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { AlertContext } from '@/layout/AlertContext'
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
import { getStockhomeRankingStat, stockMyAcctPos } from '@/api/us-trade'
import { setShowBalance, setIsLoggedIn } from '@/store/slices/userslices'
import AreaRangeChartPage from './AreaRangeChartPage'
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
import { CartesianChart, Line, useChartPressState, useAreaPath } from 'victory-native'
import AlignAndroidText from '@/components/AlignAndroidText'
import { Button, ButtonText } from '@/components/ui/button'
import homeAD1 from '@/assets/images/homeImgs/homeAD1.png'
import PagerView from 'react-native-pager-view'
import { useIsFocused } from '@react-navigation/native'
import { jsTheme } from '@/theme/jstheme'

const HomeSwiper = ({ route, navigation }) => {
    const dispatch = useDispatch()
    const { t } = useTranslation()
    const isFocused = useIsFocused()
    const timerAccectRef = useRef(null) // 定时器引用
    const pagerRef = useRef(null)

    const [loading, setLoading] = useState(false)
    const { theme, showBalance, isLoggedIn } = useSelector((state) => state.user)
    const { state, isActive } = useChartPressState({ x: 0, y: { highTmp: 0 } })
    const [displayValue, setDisplayValue] = useState('165826.01')
    const [currentAmount, setCurrentAmount] = useState({ nowAmtTotal: 0, pnlTotal: 0, pnlRate: 0 })

    const goToLogin = () => {
        dispatch(setIsLoggedIn(false))
    }
    const DATA = useMemo(() => {
        return Array.from({ length: 60 }, (_, i) => ({
            day: i,
            highTmp: 40 + 30 * Math.random(),
        }))
    }, [])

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
        const res = await stockMyAcctPos({
            symbol: '',
            userId: 1,
        })
        // console.log('[ 我的持仓首页 ] >', res.data)

        if (res.extra.code == 0) {
            if (res.data?.nowAmtTotal == currentAmount?.nowAmtTotal) {
                return
            }
            setCurrentAmount(res.data)
        }
    }, [setCurrentAmount])

    useAnimatedReaction(
        () => state.y.highTmp.value.value,
        (currentValue, prevValue) => {
            if (!isActive) return
            if (Math.abs(currentValue - prevValue) > 0.01) {
                runOnJS(setDisplayValue)(currentValue.toFixed(2))
            }
        },
        [isActive],
    )
    return (
        <PagerView
            ref={pagerRef}
            style={{
                width: '100%',
                height: 120,
            }}
            // onPageScroll={onPageScroll}
            initialPage={0}
        >
            <HStack className="w-full px-4 border justify-center items-center border-[--color-border-line] bg-[--color-background-primary50] rounded-2xl ">
                <VStack className="flex-1 gap-2">
                    <Text className="text-[--color-text] font-semibold text-[14px]">
                        MSX has fully upgraded its domain to msx.com →
                    </Text>
                    <Text className="text-[--color-text-weak] text-[12px]">
                        Less typing, more trading and profit
                    </Text>
                </VStack>
                <VStack>
                    <Image
                        source={homeAD1}
                        style={{
                            width: 90,
                            height: 88,
                        }}
                        contentFit="contain"
                    />
                    <Text
                        className="text-[--color-text] text-[12px]"
                        style={{
                            position: 'absolute',
                            top: 0,
                            right: 0,
                        }}
                    >
                        1<Text className="text-[--color-text-subtle-weak]">/3</Text>
                    </Text>
                </VStack>
            </HStack>
            <HStack className="w-full px-4 border justify-center items-center border-[--color-border-line] bg-[--color-background-primary50] rounded-2xl ">
                <VStack className="flex-1 gap-2">
                    <Text className="text-[--color-text] font-semibold text-[14px]">
                        MSX has fully upgraded its domain to msx.com →
                    </Text>
                    <Text className="text-[--color-text-weak] text-[12px]">
                        Less typing, more trading and profit
                    </Text>
                </VStack>
                <VStack>
                    <Image
                        source={homeAD1}
                        style={{
                            width: 90,
                            height: 88,
                        }}
                        contentFit="contain"
                    />
                    <Text
                        className="text-[--color-text] text-[12px]"
                        style={{
                            position: 'absolute',
                            top: 0,
                            right: 0,
                        }}
                    >
                        2<Text className="text-[--color-text-subtle-weak]">/3</Text>
                    </Text>
                </VStack>
            </HStack>
            <HStack className="w-full px-4 border justify-center items-center border-[--color-border-line] bg-[--color-background-primary50] rounded-2xl ">
                <VStack className="flex-1 gap-2">
                    <Text className="text-[--color-text] font-semibold text-[14px]">
                        MSX has fully upgraded its domain to msx.com →
                    </Text>
                    <Text className="text-[--color-text-weak] text-[12px]">
                        Less typing, more trading and profit
                    </Text>
                </VStack>
                <VStack>
                    <Image
                        source={homeAD1}
                        style={{
                            width: 90,
                            height: 88,
                        }}
                        contentFit="contain"
                    />
                    <Text
                        className="text-[--color-text] text-[12px]"
                        style={{
                            position: 'absolute',
                            top: 0,
                            right: 0,
                        }}
                    >
                        3<Text className="text-[--color-text-subtle-weak]">/3</Text>
                    </Text>
                </VStack>
            </HStack>
        </PagerView>
    )
}
export default HomeSwiper
