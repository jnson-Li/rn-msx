import { View, Text, TouchableOpacity, Dimensions, Platform } from 'react-native'
import { useState, useCallback, useEffect, useRef, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import FloatingTextInput from '@/components/FloatingTextInput'
import { useIsFocused } from '@react-navigation/native'
import { useToast } from '@/hooks/useToast.jsx'
import StepSelector from '@/components/StepSelector'
import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'
import Animated, {
    useSharedValue,
    useAnimatedReaction,
    useAnimatedScrollHandler,
    useAnimatedRef,
    scrollTo,
    runOnJS,
    useDerivedValue,
    Easing,
    withTiming,
    runOnUI,
} from 'react-native-reanimated'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import TabView from '@/components/TabView'
import Icon from '@/components/Icon'
import SpotStocksHeader from './components/SpotStocksHeader'
import ButtonTabs from '@/components/ButtonTabs'
import DropdownSelector from '@/components/DropdownSelector'
import {
    favoriteAdd,
    favoriteDelete,
    favoriteCheck,
    queryUsStocksDetail,
    stockMyAcctPos,
    queryUsStocksList,
} from '@/api/us-trade.js'
import AlignAndroidText from '@/components/AlignAndroidText'
import { useSelector, useDispatch } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'
import crashlytics, { log } from '@react-native-firebase/crashlytics'
import SkeletonLoading from 'expo-skeleton-loading'
import StageSliderReanimated from '../../components/StageSliderReanimated'
import { ThemedRefreshControl, ThemedRefreshOverlay } from '@/components/ThemedRefreshControl'
import { formatNumber, addressAbbreviationOther, truncateDecimals } from '@/utils/utils.js'
import CurrentEntrustment from './components/CurrentEntrustment'
import OrderHistory from './components/OrderHistory'
import CurrentHoldings from '@/views/stonks100-details/components/CurrentHoldings'
import { HStack, VStack, Input, InputField, InputSlot } from '@/components/ui'
import { TopUp } from '@/assets/icon'
import { useRemountRefresh } from '@/hooks/useRemountRefresh'

const wait = (timeout) => {
    return new Promise((resolve) => {
        setTimeout(resolve, timeout)
    })
}
const SpotStocks = ({ route }) => {
    const detailInfo = route?.params
    const { t, i18n } = useTranslation()
    const isFocused = useIsFocused()
    const [currentUS, setCurrentUS] = useState({})
    const { period, theme, isLoggedIn } = useSelector((state) => state.user)
    const { stonksTermsConfirmation } = useSelector((state) => state.auth)
    const { refreshKey, refreshControlProps, triggerRefresh } = useRemountRefresh()

    const [priceType, setPriceType] = useState(0)
    const [isSwapped, setIsSwapped] = useState(false)
    const [priceLimitInput, setPriceLimitInput] = useState('') // 价格限制输入框
    const [stocksCount, setStocksCount] = useState('') // 数量
    const [stocksMoney, setStocksMoney] = useState('') // 金额
    const [isFocusCode, setIsFocusCode] = useState(false)
    const [notUsTradeTime, setNotUsTradeTime] = useState(false) // 是否在交易时间内
    const [buyLoading, setBuyLoading] = useState(false)
    const [usSharesObj, setUsSharesObj] = useState({ symbol: '' })
    const [hasSymbol, setHasSymbol] = useState(false)
    const [usSharesInput, setUsSharesInput] = useState('') // 美股输入框
    const [legalTenderInput, setLegalTenderInput] = useState('') // 法币输入框
    const [legalTenderObj, setLegalTenderObj] = useState({}) // 法币对象

    const [stage, setStage] = useState(0)
    const [percent, setPercent] = useState(0)

    const [scrollEnabled, setScrollEnabled] = useState(false)
    const timerAccectRef = useRef(null) // 定时器引用

    const outerRef = useAnimatedRef()
    const outerScrollY = useSharedValue(0)
    const headerHeight = useSharedValue(0)
    const outerScrollEnabled = useSharedValue(false)
    const { height } = Dimensions.get('window')

    const tradeTypes = [
        {
            key: 'market',
            title: t('stonks_market_order'),
        },
        {
            key: 'limit',
            title: t('stonks_limit_order'),
        },
    ]
    const routes = useMemo(() => {
        return [
            {
                title: t('ok_component_okline_trade_settings_show_order_line'),
                component: CurrentEntrustment,
                customProps: {
                    outerScrollY,
                    headerHeight,
                    outerRef,
                    scrollEnabled,
                },
            },
            {
                title: t('stonks_trade_history_orders'),
                component: OrderHistory,
                customProps: {
                    outerScrollY,
                    headerHeight,
                    outerRef,
                    scrollEnabled,
                },
            },
        ]
    }, [currentUS?.symbol, t, i18n.language])

    const [currentDealType, setCurrentDealType] = useState(tradeTypes[0])

    const scrollHandler = useAnimatedScrollHandler({
        onScroll: (e) => {
            const y = Math.round(e.contentOffset.y)
            const hh = Math.round(headerHeight.value)
            const dy = y - outerScrollY.value
            console.log(
                'ScrollView滚动距离:' + y,
                '头部高度:' + hh,
                outerScrollY.value,
                scrollEnabled,
            )
            if (y < hh) {
                // console.log('ScrollView接近子列表:', y, hh)
                outerScrollEnabled.value = false
                outerScrollY.value = y
            } else {
                // console.log('子列表到位:', outerScrollY.value)
                outerScrollEnabled.value = true
                outerScrollY.value = hh
                scrollTo(outerRef, 0, hh, false)
            }
        },
    })

    useAnimatedReaction(
        () => outerScrollEnabled.value,
        (enabled) => {
            console.log('[ enabled ] >', enabled)
            runOnJS(setScrollEnabled)(enabled)
        },
    )

    const getStockMyAcctPos = async () => {
        try {
            const res = await stockMyAcctPos({ symbol: '', userId: 1 })

            if (res?.extra?.code !== 0) {
                console.warn('getStockMyAcctPos failed', res)
                return
            }

            const items = res?.data?.items ?? []
            dispatch(setMyAcctPosList(items))
            let foundLegal = null
            let foundUsShares = null

            for (const item of items) {
                if (!foundLegal && (item.symbol === 'USD' || item.symbol === 'USDT')) {
                    foundLegal = item
                }
                if (!foundUsShares && item.symbol === currentUS.symbol) {
                    foundUsShares = item
                }
                if (foundLegal && foundUsShares) break
            }

            const defaultLegal = {
                symbol: 'USDT',
                tokenKey: 'USD',
                balance: '0',
                pnlAmt: '0',
                pnlRatio: '0',
                price: '1',
                amtTotal: '0',
                dayclose: '0',
            }

            const defaultUsShares = {
                ...currentUS,
                balance: '0',
                pnlAmt: '0',
                amtTotal: '0',
            }

            setLegalTenderObj(foundLegal ?? defaultLegal)
            setUsSharesObj(foundUsShares ?? defaultUsShares)
        } catch (error) {
            console.error('getStockMyAcctPos error:', error)
        } finally {
            setHasSymbol(false)
        }
    }

    const handleSwap = useMemo(() => {
        if (priceType == 1) {
            return stonksTermsConfirmation
        } else {
            return stonksTermsConfirmation && !notUsTradeTime
        }
    }, [isLoggedIn, priceType, notUsTradeTime, stonksTermsConfirmation])

    const getStockDetail = async () => {
        try {
            const res = await queryUsStocksDetail(detailInfo.symbol, { lang: i18n.language })
            if (res.extra.code == 0) {
                console.log('[ res.data个股详情 ] >', res.data)
                setCurrentUS(res.data)
                return true
            }
            return false
        } catch (error) {
            console.error('Error fetching stock details:', error)
            return false
        } finally {
        }
    }

    const getQueryUsStocksList = () => {
        setUsSharesInput('')
        setLegalTenderInput('')
    }

    const getStock = async () => {
        queryUsStocksList({
            page: 1,
            pageSize: 2,
        }).then((res) => {
            if (res.data.data) {
                setCurrentUS(res.data.data[0])
            } else {
                setCurrentUS({ symbol: 'AAPL' })
            }
        })
    }
    const fetchData = async () => {
        console.log('[ detailInfo ]', detailInfo, '< [ detailInfo] ] >')
        if (detailInfo && typeof detailInfo === 'object') {
            if (Object.keys(detailInfo)?.length > 1) {
                setCurrentUS(detailInfo)
                return
            } else if (Object.keys(detailInfo)?.length == 1) {
                const res = await getStockDetail()
                if (res) return
            }
        }
        // if (stonkList[0]) {
        //     setCurrentUS(stonkList[0])
        //     return
        // }
        await getStock()
    }

    // const getIsTrade = async () => {
    //     const res = await isTrade()
    //     if (res.extra.code == 0) {
    //         setNotUsTradeTime(!res.data.isTrade)
    //         if (res.data.startTradeTime && !res?.data?.isTrade) {
    //             setCountdown(res.data.startTradeTime)
    //         }
    //     }
    // }

    useEffect(() => {
        fetchData()
    }, [detailInfo?.symbol])

    useEffect(() => {
        // getIsTrade()
        getQueryUsStocksList()
        if (currentUS.symbol) {
            setHasSymbol(true)
            getStockMyAcctPos()
            timerAccectRef.current = setInterval(() => {
                getStockMyAcctPos()
            }, 10000)
        }
        return () => {
            if (timerAccectRef.current) {
                clearTimeout(timerAccectRef.current)
                timerAccectRef.current = null
            }
        }
    }, [currentUS.symbol])
    return (
        <View key={refreshKey} style={{ flex: 1 }} className="bg-[--bg-color]">
            <SpotStocksHeader currentUS={currentUS} />
            <Animated.ScrollView
                ref={outerRef}
                onScroll={scrollHandler}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 100 }}
                scrollEnabled={true}
                refreshControl={<ThemedRefreshControl {...refreshControlProps} />}
            >
                {/* 顶部 Header，用于测量 headerHeight */}
                <Animated.View
                    onLayout={(e) => {
                        headerHeight.value = e.nativeEvent.layout.height
                    }}
                >
                    <VStack className="px-4">
                        <ButtonTabs
                            type="black"
                            options={[t('swaptrade_home_txs_buy'), t('swaptrade_home_txs_sell')]}
                            onChange={(index) => {
                                setPriceType(index)
                            }}
                        />
                        <DropdownSelector
                            renderTrigger={() => (
                                <View className="flex-row items-center justify-between px-4  h-11 w-gull rounded-lg bg-[--color-background-primary100]">
                                    <AlignAndroidText
                                        className="text-[--color-text]"
                                        style={{
                                            fontSize: 14,
                                        }}
                                        fontWeight="medium"
                                    >
                                        {currentDealType.title}
                                    </AlignAndroidText>
                                    <Icon
                                        className="text-[--color-text-weak]"
                                        size={14}
                                        icon="&#xe638;"
                                    />
                                </View>
                            )}
                            renderItem={(item) => (
                                <HStack className="items-center w-full h-12 pl-4">
                                    <Text className="text-[12px] text-[--color-text]">
                                        {item.title}
                                    </Text>
                                </HStack>
                            )}
                            options={tradeTypes}
                            defaultSelectedKey={currentDealType.key}
                            dropdownStyle={{
                                top: 40,
                                left: 0,
                                width: '100%',
                                maxHeight: 300,
                            }}
                            onSelect={(opction) => {
                                setCurrentDealType(opction)
                            }}
                        />
                        {currentDealType.key == 'market' ? (
                            <>
                                <FloatingTextInput
                                    label={t('commonall_enterfield_title_price')}
                                    value={priceLimitInput}
                                    onChangeText={setPriceLimitInput}
                                    rightElement={
                                        <Text className="text-[--color-text] font-semibold text-[16px]">
                                            USD
                                        </Text>
                                    }
                                />
                                <FloatingTextInput
                                    label={t('commonall_colheader_title_amount')}
                                    value={stocksCount}
                                    onChangeText={setStocksCount}
                                    rightElement={
                                        <DropdownSelector
                                            renderTrigger={() => (
                                                <View className="flex-row items-center justify-between px-4  h-11 w-gull rounded-lg bg-[--color-background-primary100]">
                                                    <AlignAndroidText
                                                        className="text-[--color-text]"
                                                        style={{
                                                            fontSize: 14,
                                                        }}
                                                        fontWeight="medium"
                                                    >
                                                        {currentDealType.title}
                                                    </AlignAndroidText>
                                                    <Icon
                                                        className="text-[--color-text-weak]"
                                                        size={14}
                                                        icon="&#xe638;"
                                                    />
                                                </View>
                                            )}
                                            renderItem={(item) => (
                                                <HStack className="items-center w-full h-12 pl-4">
                                                    <Text className="text-[12px] text-[--color-text]">
                                                        {item.title}
                                                    </Text>
                                                </HStack>
                                            )}
                                            options={tradeTypes}
                                            defaultSelectedKey={currentDealType.key}
                                            dropdownStyle={{
                                                top: 40,
                                                left: 0,
                                                width: '100%',
                                                maxHeight: 300,
                                            }}
                                            onSelect={(opction) => {
                                                setCurrentDealType(opction)
                                            }}
                                        />
                                    }
                                />
                            </>
                        ) : (
                            <>
                                <HStack
                                    className={`items-center h-14 mt-4 rounded-xl bg-[--color-background-primary100] flex-1 px-4 `}
                                >
                                    <Text className="text-[--color-text-weak] text-[16px]">
                                        市价
                                    </Text>
                                </HStack>
                                <FloatingTextInput
                                    label={t('commonall_enterfield_title_price')}
                                    value={stocksMoney}
                                    onChangeText={setStocksMoney}
                                    rightElement={
                                        <Text className="text-[--color-text] font-semibold text-[16px]">
                                            USD
                                        </Text>
                                    }
                                />
                            </>
                        )}

                        <StageSliderReanimated
                            stages={5}
                            initialStage={0}
                            activeColor={jsTheme[theme].colorText}
                            inactiveColor={jsTheme[theme].colorBackgroundPrimary100}
                            circleRadius={4}
                            dotSize={12}
                            lineThickness={2}
                            onStageChange={setStage}
                            onPercentChange={setPercent}
                            style={{ height: 36, paddingTop: 8 }}
                        />
                        {currentDealType.key == 'market' && (
                            <FloatingTextInput
                                label={t('commonall_enterfield_title_price')}
                                value={stocksMoney}
                                onChangeText={setStocksMoney}
                                rightElement={
                                    <Text className="text-[--color-text] font-semibold text-[16px]">
                                        USD
                                    </Text>
                                }
                            />
                        )}
                        <HStack className="items-center justify-between w-full mt-2 ">
                            <Text className="text-[--color-text-weak]  text-[14px]">
                                {t('account_asset_available')}
                            </Text>
                            <HStack className="items-center ">
                                <Text className="text-[--color-text] text-[14px]">
                                    {(isSwapped
                                        ? usSharesObj?.balance
                                        : legalTenderObj?.useBalance) || 0.0}
                                </Text>
                                <HStack className="items-center bg-[--color-text-green] px-2 h-8 rounded-full gap-1 ml-2">
                                    <TopUp />
                                    <AlignAndroidText
                                        className="text-[#000000] text-[14px]"
                                        fontWeight="medium"
                                    >
                                        {t('commonall_column_tab_receive')}
                                    </AlignAndroidText>
                                </HStack>
                            </HStack>
                        </HStack>
                        <HStack className="items-center justify-between w-full mt-2 ">
                            <Text className="text-[--color-text-weak]  text-[14px]">可买</Text>
                            <Text className="text-[--color-text]  text-[14px]">
                                8888.888 APPL.d
                            </Text>
                        </HStack>
                        <Text className="text-[--color-text-subtle] mt-4  text-[12px]">
                            {t('stonks_current_market_conditions')}
                        </Text>
                        <Button
                            className={`w-full h-12 rounded-full my-4 px-4 ${!isLoggedIn ? 'bg-[--color-text]' : priceType === 0 ? 'bg-[--color-text-up]' : 'bg-[--color-text-down]'} items-center justify-center`}
                            onPress={() => {
                                handlePlaceOrder()
                            }}
                            disabled={!handleSwap || buyLoading}
                        >
                            {buyLoading && <ButtonSpinner color={'#d9d9d9'} />}

                            <AlignAndroidText
                                fontWeight="medium"
                                className={`${
                                    !isLoggedIn ? 'text-[--color-text-high]' : 'text-[--color-text]'
                                } text-[16px]`}
                            >
                                {!isLoggedIn
                                    ? '登录后交易'
                                    : priceType === 0
                                      ? `${t('swaptrade_home_txs_buy')}`
                                      : `${t('swaptrade_home_txs_sell')}`}
                            </AlignAndroidText>
                        </Button>
                    </VStack>
                </Animated.View>
                <Animated.View style={{ flex: 1, minHeight: height - 100 }}>
                    <TabView tabs={routes} />
                </Animated.View>
            </Animated.ScrollView>
            <ThemedRefreshOverlay refreshing={refreshControlProps?.refreshing} />
        </View>
    )
}

export default SpotStocks
