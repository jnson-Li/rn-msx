import { Text, View, TouchableOpacity, StyleSheet, Dimensions } from 'react-native'
import Animated, {
    useSharedValue,
    useAnimatedReaction,
    useAnimatedScrollHandler,
    useAnimatedGestureHandler,
    useAnimatedRef,
    scrollTo,
    runOnJS,
} from 'react-native-reanimated'
import { PanGestureHandler } from 'react-native-gesture-handler'
import { CartesianChart, Line, useChartPressState } from 'victory-native'
import { Image } from 'expo-image'
import { useIsFocused } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useEffect, useState, useRef, useMemo, useCallback } from 'react'
import { HStack, VStack } from '@/components/ui'
import { useSelector, useDispatch } from 'react-redux'
import Icon from '@/components/Icon'
import { queryUsStocksList, stockMyAcctPos } from '@/api/us-trade'
// import TokenList from '@/views/home/components/TokenList'
import Stonks100List from '@/views/home/components/Stonks100List'
import { Circle, Line as SkiaLine } from '@shopify/react-native-skia'
import { useNavigation } from '@react-navigation/core'
import Separator from '../../components/Separator'
import SearchStonksList from './components/SearchStonksList'
import AlignAndroidText from '@/components/AlignAndroidText'
import ContractSearchComponent from './components/ContractSearchComponent'
// import AsyncStorage from '@react-native-async-storage/async-storage'
import DottedUnderlineText from './components/DottedUnderlineText'
import { setShowBalance, setIsLoggedIn } from '@/store/slices/userslices'
import ReceiveCommon from './components/ReceiveCommon'
import StockContractsList from '@/views/market/components/StockContractsList'
import SendModule from './components/SendModule'
import {
    Actionsheet,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
    ActionsheetBackdrop,
} from '@/components/ui/actionsheet'
import { Button, ButtonText } from '@/components/ui/button'
import { Input, InputField } from '@/components/ui'
import { jsTheme } from '@/theme/jstheme'
import Blurred3DBadge from '@/components/Blurred3DImage'
import PagerView from 'react-native-pager-view'

import TabView from '@/components/TabView'
import * as MediaLibrary from 'expo-media-library'
import HomeMessage from '../../assets/icon/HomeMessage'
import HomeService from '../../assets/icon/HomeService'
import HomeMore from '../../assets/icon/HomeMore'
import RiseIcon from '../../assets/icon/RiseIcon'
import fallIcon from '../../assets/icon/fallIcon'
import homeAD1 from '@/assets/images/homeImgs/homeAD1.png'
import homeLogin from '@/assets/images/homeImgs/homeLogin.png'
const HEADER_HEIGHT = 50 // 你的头部高度
export default function HomePage() {
    const dispatch = useDispatch()
    const isFocused = useIsFocused()
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    const { theme, showBalance, isLoggedIn } = useSelector((state) => state.user)
    const [contractSearch, setContractSearch] = useState(false)
    const [currentAmount, setCurrentAmount] = useState({ nowAmtTotal: 0, pnlTotal: 0, pnlRate: 0 })
    const [showActionsheet, setShowActionsheet] = useState(false)
    const [sendModule, setSendModule] = useState(false)
    const [receiveModule, setReceiveModule] = useState(false)
    const [tabIndex, setTabIndex] = useState(0)
    const timerAccectRef = useRef(null) // 定时器引用
    const pagerRef = useRef(null)
    const { state, isActive } = useChartPressState({ x: 0, y: { highTmp: 0 } })
    const [displayValue, setDisplayValue] = useState('165826.01')

    const [status, requestPermission] = MediaLibrary.usePermissions()

    const outerRef = useAnimatedRef()
    const outerScrollY = useSharedValue(0)
    const headerHeight = useSharedValue(0)

    // 外层滚动事件（记录 outerScrollY）
    const scrollHandler = useAnimatedScrollHandler({
        onScroll: (e) => {
            outerScrollY.value = e.contentOffset.y
            console.log('[ e.contentOffset.y ] >', e.contentOffset.y)
            const y = e.contentOffset.y
            if (y >= headerHeight.value) {
                scrollTo(outerRef, 0, headerHeight.value, false)
                outerScrollY.value = headerHeight.value
            } else {
                outerScrollY.value = y
            }
        },
    })

    // 🧩 手势控制器 — 下拉时联动外层滚动
    const gestureHandler = useAnimatedGestureHandler({
        onActive: (event) => {
            if (event.translationY > 0 && outerScrollY.value > 0) {
                const newY = Math.max(outerScrollY.value - event.translationY * 0.5, 0)
                scrollTo(outerRef, 0, newY, false)
                outerScrollY.value = newY
            }
        },
    })

    const routes = useMemo(() => {
        return [
            // { title: t('swaptrade_market_tab_tokens'), component: TokenList },
            {
                title: t('dela_stonks100'),
                component: Stonks100List,
                customProps: {
                    categoryPosition: 'right',
                    outerScrollY,
                    headerHeight,
                    outerRef,
                },
            },
            {
                title: 'RWA ' + t('trade_chart_function_filter_options_futures'),
                component: StockContractsList,
                customProps: {
                    outerScrollY,
                    headerHeight,
                    outerRef,
                },
            },
        ]
    }, [outerScrollY, i18n.language])

    const checkHandle = () => {
        if (status === null) {
            requestPermission()
        }
    }
    useEffect(() => {
        checkHandle()
    }, [])
    const contractSearchHandleClose = () => setContractSearch(false)
    const searchHandleOpen = () => {
        if (tabIndex === 0) {
            setShowActionsheet(true)
        } else {
            setContractSearch(true)
        }
    }
    const handleClose = () => setShowActionsheet(false)
    const sendModuleOpen = () => setSendModule(true)
    const receiveModuleOpen = () => setReceiveModule(true)
    const sendModuleClose = () => setSendModule(false)
    const receiveModuleClose = () => setReceiveModule(false)

    const threeData = [
        {
            icon: 'https://test.test9527.xyz/files/uploads/stock_icons/AAPL_icon.png',
            symbol: 'APPL',
            price: '234',
            change: '+0.01',
        },
        {
            icon: 'https://test.test9527.xyz/files/uploads/stock_icons/AAPL_icon.png',
            symbol: 'APPL',
            price: '234',
            change: '+0.01',
        },
        {
            icon: 'https://test.test9527.xyz/files/uploads/stock_icons/AAPL_icon.png',
            symbol: 'APPL',
            price: '234',
            change: '+0.01',
        },
    ]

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

    const goToLogin = () => {
        dispatch(setIsLoggedIn(false))
    }
    const DATA = useMemo(() => {
        return Array.from({ length: 60 }, (_, i) => ({
            day: i,
            highTmp: 40 + 30 * Math.random(),
        }))
    }, [])

    useAnimatedReaction(
        () => state.y.highTmp.value.value,
        (currentValue) => {
            if (isActive) {
                runOnJS(setDisplayValue)(currentValue.toFixed(2))
            } else {
                runOnJS(setDisplayValue)('165826.01')
            }
        },
        [isActive],
    )
    return (
        <View className="flex-1 bg-[--bg-color] pt-4 px-4">
            <View className="flex-row items-center justify-between h-12 gap-3 ">
                <TouchableOpacity onPress={() => navigation.push('HomeDrawer')}>
                    <HomeMore />
                </TouchableOpacity>
                <Input
                    className="border-0 my-4 flex-1 rounded-3xl bg-[--color-background-primary100]"
                    variant="outline"
                    size="md"
                    isDisabled={false}
                    isInvalid={false}
                    isReadOnly={false}
                >
                    <Icon size={20} className="ml-4 text-[--color-text]" icon="&#xe620;" />
                    <InputField
                        className="text-[--color-text]"
                        placeholderTextColor={
                            theme == 'dark'
                                ? jsTheme.dark.colorTextSubtle
                                : jsTheme.light.colorTextSubtle
                        }
                        placeholder={t('stonks_search_name_or_code')}
                        // value={searchText}
                        // onChangeText={(text) => setSearchText(text)}
                    />
                </Input>
                <TouchableOpacity onPress={() => navigation.push('HomeDrawer')}>
                    <HomeService />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => navigation.push('HomeDrawer')}>
                    <HomeMessage />
                </TouchableOpacity>
            </View>
            <PanGestureHandler onGestureEvent={gestureHandler}>
                <Animated.View style={{ flex: 1 }}>
                    <Animated.ScrollView
                        ref={outerRef}
                        onScroll={scrollHandler}
                        scrollEventThrottle={16}
                        bounces={false}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingBottom: 200 }}
                    >
                        <View
                            onLayout={(e) => {
                                headerHeight.value = e.nativeEvent.layout.height
                            }}
                        >
                            {!isLoggedIn ? (
                                <VStack className="items-center justify-center w-full ">
                                    <Image
                                        source={homeLogin}
                                        style={{
                                            width: 160,
                                            height: 160,
                                        }}
                                        contentFit="contain"
                                    />
                                    <Text className="text-[--color-text] font-medium text-[14px]">
                                        注册即可开启美股交易
                                    </Text>
                                    <Button
                                        className={`w-full h-14 mt-10 rounded-lg  bg-[--btn-bg-color] px-4  items-center justify-center`}
                                        onPress={() => {
                                            goToLogin()
                                        }}
                                    >
                                        <ButtonText className="text-[--color-text-high] text-lg">
                                            {t('commonall_modal_btn_log_in')}
                                        </ButtonText>
                                    </Button>
                                </VStack>
                            ) : (
                                <VStack>
                                    <HStack className="items-center w-full gap-2 mt-4 mb-2">
                                        <AlignAndroidText
                                            className="text-[--color-text-weak] font-medium"
                                            style={{
                                                fontSize: 14,
                                            }}
                                            fontWeight="medium"
                                        >
                                            {t('stonks_stock_account_balance')}
                                        </AlignAndroidText>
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
                                                            rotateZ: showBalance
                                                                ? `-90deg`
                                                                : '90deg',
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
                                        <HStack className="items-center justify-between w-full gap-2">
                                            <VStack className="my-2">
                                                <Text className="text-[--color-text] text-[32px] font-semibold">
                                                    {'$' + (currentAmount?.nowAmtTotal || 0)}
                                                </Text>

                                                <HStack className="items-center w-full gap-2 mt-2">
                                                    <TouchableOpacity
                                                        onPress={() => {
                                                            navigation.navigate('AccontPage')
                                                        }}
                                                    >
                                                        <DottedUnderlineText
                                                            dotColor={jsTheme[theme].colorText}
                                                        >
                                                            今日收益
                                                        </DottedUnderlineText>
                                                    </TouchableOpacity>
                                                    <Text
                                                        className={`${
                                                            Number(currentAmount?.pnlTotal) < 0
                                                                ? 'text-[--color-text-down]'
                                                                : Number(currentAmount?.pnlTotal) >
                                                                    0
                                                                  ? 'text-[--color-text-up]'
                                                                  : 'text-[--color-text-weak]'
                                                        }`}
                                                    >
                                                        {(Number(currentAmount?.pnlTotal) || 0) < 0
                                                            ? '-$' +
                                                              Math.abs(
                                                                  Number(currentAmount?.pnlTotal) ||
                                                                      0,
                                                              )
                                                            : Number(currentAmount?.pnlTotal) > 0
                                                              ? '+$' +
                                                                (Number(currentAmount?.pnlTotal) ||
                                                                    0)
                                                              : '$' +
                                                                Number(currentAmount?.pnlTotal)}
                                                    </Text>
                                                    <Text
                                                        className={` mr-[8px]  ${
                                                            Number(currentAmount?.pnlRate) < 0
                                                                ? 'text-[--color-text-down]'
                                                                : Number(currentAmount?.pnlRate) > 0
                                                                  ? 'text-[--color-text-up]'
                                                                  : 'text-[--color-text-weak]'
                                                        }`}
                                                    >
                                                        (
                                                        {(Number(currentAmount?.pnlRate) || 0) +
                                                            '%'}
                                                        )
                                                    </Text>
                                                </HStack>
                                            </VStack>
                                            <View style={{ width: '46%' }}>
                                                <CartesianChart
                                                    data={DATA}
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
                                        </HStack>
                                    )}
                                </VStack>
                            )}

                            <HStack className="items-center justify-between w-full gap-4 my-8">
                                {threeData.map((item) => (
                                    <VStack className="flex-1  py-4 px-2 rounded-lg gap-2 bg-[--color-background-primary50]">
                                        <HStack className="items-center justify-start gap-2">
                                            <Blurred3DBadge
                                                containerSize={20}
                                                size={16}
                                                src={item.icon}
                                                symbol={item.symbol}
                                            />
                                            <Text className="text-[--color-text] text-[14px]">
                                                {item.symbol + '.M'}
                                            </Text>
                                        </HStack>
                                        <Text className="text-[--color-text] text-[14px]">
                                            {'$' + item.price}
                                        </Text>
                                        <HStack className="items-center">
                                            <RiseIcon></RiseIcon>
                                            <Text className="text-[--color-text] text-[14px]">
                                                {item.change}
                                            </Text>
                                        </HStack>
                                    </VStack>
                                ))}
                            </HStack>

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
                                            1
                                            <Text className="text-[--color-text-subtle-weak]">
                                                /3
                                            </Text>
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
                                            2
                                            <Text className="text-[--color-text-subtle-weak]">
                                                /3
                                            </Text>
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
                                            3
                                            <Text className="text-[--color-text-subtle-weak]">
                                                /3
                                            </Text>
                                        </Text>
                                    </VStack>
                                </HStack>
                            </PagerView>
                        </View>

                        <Animated.View
                            style={[
                                {
                                    marginTop: 16,
                                    width: '100%',
                                    height: '100%',
                                },
                            ]}
                        >
                            <TabView
                                tabs={routes}
                                onChange={(index, tabName) => setTabIndex(index)}
                            />
                        </Animated.View>
                    </Animated.ScrollView>
                </Animated.View>
            </PanGestureHandler>
            <Actionsheet
                isOpen={contractSearch}
                snapPoints={[80]}
                onClose={contractSearchHandleClose}
            >
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="items-center justify-between w-full">
                            <Text className="text-[--color-text] text-[16px] font-[500]">
                                {t('swaptrade_navigator_input_search_market')}
                            </Text>
                        </HStack>

                        <Separator />

                        <ContractSearchComponent
                            navigation={navigation}
                            close={contractSearchHandleClose}
                        />
                    </View>
                </ActionsheetContent>
            </Actionsheet>
            <Actionsheet isOpen={showActionsheet} snapPoints={[80]} onClose={handleClose}>
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="items-center justify-between w-full">
                            <Text className="text-[--color-text] text-[16px] font-[500]">
                                {t('stonks_search_name_or_code')}
                            </Text>
                        </HStack>

                        <Separator />

                        <SearchStonksList navigation={navigation} close={handleClose} />
                    </View>
                </ActionsheetContent>
            </Actionsheet>
            <Actionsheet isOpen={receiveModule} snapPoints={[80]} onClose={receiveModuleClose}>
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="flex-1">
                        <HStack className="items-center justify-between w-full">
                            <HStack className="items-center gap-3">
                                <Text className="text-[--color-text] text-[20px] font-[500]">
                                    {/* {ReceivingType ? '普通接收' : '快捷接收'} */}
                                    {t('commonall_column_tab_receive')}
                                </Text>
                                {/* <TouchableOpacity
                                    onPress={() => setReceivingType(!ReceivingType)}
                                    className="flex-row border border-[--color-text-subtle-weak] rounded-full p-2 border-solid items-center justify-between"
                                >
                                    <Icon
                                        size={16}
                                        className=" text-[--color-text]"
                                        icon="&#xe605;"
                                    />
                                    <Text className="text-[--color-text] text-[16px] font-[500]">
                                        {!ReceivingType ? '普通接收' : '快捷接收'}
                                    </Text>
                                </TouchableOpacity> */}
                            </HStack>
                            <TouchableOpacity onPress={() => receiveModuleClose()}>
                                <Icon size={20} className=" text-[--color-text]" icon="&#xe63e;" />
                            </TouchableOpacity>
                        </HStack>
                        <Separator />
                        <ReceiveCommon navigation={navigation} close={receiveModuleClose} />
                    </View>
                </ActionsheetContent>
            </Actionsheet>

            <Actionsheet isOpen={sendModule} snapPoints={[80]} onClose={sendModuleClose}>
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="flex-1">
                        <HStack className="items-center justify-between w-full">
                            <Text className="text-[--color-text] text-[20px] font-[500]">
                                {t('account_send')}
                            </Text>

                            <TouchableOpacity onPress={() => sendModuleClose()}>
                                <Icon size={20} className=" text-[--color-text]" icon="&#xe63e;" />
                            </TouchableOpacity>
                        </HStack>
                        <Separator />
                        <SendModule
                            navigation={navigation}
                            isFocused={isFocused}
                            close={sendModuleClose}
                            currentAmount={currentAmount}
                        />
                    </View>
                </ActionsheetContent>
            </Actionsheet>
        </View>
    )
}
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    header: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: HEADER_HEIGHT,
        backgroundColor: '#2196f3',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    headerText: { color: '#fff', fontSize: 18 },
    outerItem: {
        height: 60,
        justifyContent: 'center',
        alignItems: 'center',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: '#ccc',
    },
})
