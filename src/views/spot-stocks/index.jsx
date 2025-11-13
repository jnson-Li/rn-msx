import { View, Text, TouchableOpacity, ScrollView, Dimensions, Platform } from 'react-native'
import { useState, useCallback, useEffect, useContext, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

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
    queryUsStocksList,
} from '@/api/us-trade.js'
import AlignAndroidText from '@/components/AlignAndroidText'
import { useSelector, useDispatch } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'

import SkeletonLoading from 'expo-skeleton-loading'
import StageSliderReanimated from '../../components/StageSliderReanimated'
import { formatNumber, addressAbbreviationOther, truncateDecimals } from '@/utils/utils.js'
import CurrentEntrustment from './components/CurrentEntrustment'
import OrderHistory from './components/OrderHistory'
import CurrentHoldings from '@/views/stonks100-details/components/CurrentHoldings'
import { HStack, VStack, Input, InputField, InputSlot } from '@/components/ui'
import { TopUp } from '@/assets/icon'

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

    const [ExchangeDistance, setExchangeDistance] = useState(166)
    const [priceType, setPriceType] = useState(0)
    const [dealType, setDealType] = useState(0)
    const [isSwapped, setIsSwapped] = useState(false)
    const [text, onChangeText] = useState('Useless Text')
    const [priceLimitInput, setPriceLimitInput] = useState('') // 价格限制输入框
    const [stocksCount, setStocksCount] = useState('') // 数量
    const [stocksMoney, setStocksMoney] = useState('') // 金额
    const [isFocusCode, setIsFocusCode] = useState(false)
    const [leverage, setLeverage] = useState(1)
    const [marks, setMarks] = useState([1, 25, 50, 75, 100])
    const [notUsTradeTime, setNotUsTradeTime] = useState(false) // 是否在交易时间内
    const [buyLoading, setBuyLoading] = useState(false)
    const [usSharesObj, setUsSharesObj] = useState({ symbol: '' })

    const [stage, setStage] = useState(0)
    const [percent, setPercent] = useState(0)

    const [scrollEnabled, setScrollEnabled] = useState(false)

    const outerRef = useAnimatedRef()
    const outerScrollY = useSharedValue(0)
    const headerHeight = useSharedValue(0)
    const outerScrollEnabled = useSharedValue(false)
    const { height } = Dimensions.get('window')

    console.log('[ scrollEnabled ] >', scrollEnabled)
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
                console.log('ScrollView接近子列表:', y, hh)
                outerScrollEnabled.value = false
                outerScrollY.value = y
            } else {
                console.log('子列表到位:', outerScrollY.value)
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

    useEffect(() => {
        fetchData()
    }, [detailInfo?.symbol])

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

    return (
        <View style={{ flex: 1 }} className="bg-[--bg-color]">
            <SpotStocksHeader currentUS={currentUS} />
            <Animated.ScrollView
                ref={outerRef}
                onScroll={scrollHandler}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 100 }}
                overScrollMode={Platform.OS == 'android' ? 'never' : 'auto'}
                bounces={Platform.OS == 'android' ? false : true}
                scrollEnabled={true}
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
                                        市价
                                    </AlignAndroidText>
                                    <Icon
                                        className="text-[--color-text-weak]"
                                        size={14}
                                        icon="&#xe638;"
                                    />
                                </View>
                            )}
                            renderItem={(item) => (
                                <HStack className="items-center justify-center w-full h-12">
                                    <Text className="text-[12px] text-[--color-text]">限价</Text>
                                </HStack>
                            )}
                            // options={items}
                            // defaultSelectedKey={tagsLabel.key}
                            dropdownStyle={{
                                top: 40,
                                left: 10,
                                width: '100%',
                                minWidth: 120,
                                maxHeight: 300,
                            }}
                            onSelect={(opction) => {
                                setDealType(opction)
                            }}
                        />
                        <HStack className="items-center justify-between w-full px-4 mt-4 rounded-xl  border-[--color-text] border  mb-2">
                            <VStack className="">
                                <Text className="text-[--color-text-subtle] text-[12px]">价格</Text>
                                <Input
                                    className=" w-[220px] h-9 border-0 bg-[transparent] "
                                    variant="outline"
                                    size="md"
                                    isDisabled={false}
                                    isInvalid={false}
                                    isReadOnly={false}
                                >
                                    <InputField
                                        className="text-[--color-text] px-0 text-[14px]"
                                        placeholderTextColor="#afafaf"
                                        placeholder="0.0"
                                        keyboardType="numeric"
                                        onChangeText={(val) => setPriceLimitInput(val)}
                                        value={priceLimitInput}
                                    />
                                </Input>
                            </VStack>
                            <Text className="text-[--color-text] font-semibold text-[16px]">
                                USD
                            </Text>
                        </HStack>
                        <Input
                            className={`px-1 h-14 mb-4 rounded-xl bg-[--color-background-primary100] w-full ${!isFocusCode ? 'border-0' : 'border-[--color-text]'} `}
                            variant="outline"
                            size="md"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            onFocus={() => setIsFocusCode(true)}
                            onBlur={() => setIsFocusCode(false)}
                        >
                            <InputField
                                className="text-[--color-text]"
                                keyboardType="numeric"
                                placeholderTextColor={
                                    theme == 'dark'
                                        ? jsTheme.dark.colorTextSubtle
                                        : jsTheme.light.colorTextSubtle
                                }
                                placeholder={t('commonall_colheader_title_amount')}
                                value={stocksCount}
                                onChangeText={(text) => {
                                    setStocksCount(text)
                                }}
                            />
                            <InputSlot className="flex-row items-center justify-center h-full pr-3 ">
                                <Text className="text-[--color-text] font-semibold text-[16px]">
                                    AAPL.d
                                </Text>
                            </InputSlot>
                        </Input>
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
                            style={{ height: 50 }}
                        />
                        <Input
                            className={`px-1 h-14 rounded-xl bg-[--color-background-primary100] w-full ${!isFocusCode ? 'border-0' : 'border-[--color-text]'} `}
                            variant="outline"
                            size="md"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            onFocus={() => setIsFocusCode(true)}
                            onBlur={() => setIsFocusCode(false)}
                        >
                            <InputField
                                className="text-[--color-text]"
                                keyboardType="numeric"
                                placeholderTextColor={
                                    theme == 'dark'
                                        ? jsTheme.dark.colorTextSubtle
                                        : jsTheme.light.colorTextSubtle
                                }
                                placeholder={t('commonall_enterfield_text_amount_ccy')}
                                value={stocksMoney}
                                onChangeText={(text) => {
                                    setStocksMoney(text)
                                }}
                            />
                            <InputSlot className="flex-row items-center justify-center h-full pr-3 ">
                                <Text className="text-[--color-text] font-semibold text-[16px]">
                                    USD
                                </Text>
                            </InputSlot>
                        </Input>
                        <HStack className="items-center justify-between w-full mt-2 ">
                            <Text className="text-[--color-text-weak]  text-[14px]">
                                {t('account_asset_available')}
                            </Text>
                            <HStack className="items-center ">
                                <Text className="text-[--color-text] text-[14px]">8888.888</Text>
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
                            className={`w-full h-14 rounded-full my-4 px-4 ${!isLoggedIn ? 'bg-[--color-text]' : priceType === 0 ? 'bg-[--color-text-up]' : 'bg-[--color-text-down]'} items-center justify-center`}
                            onPress={() => {
                                handlePlaceOrder()
                            }}
                            disabled={!handleSwap || buyLoading}
                        >
                            {buyLoading && <ButtonSpinner color={'#d9d9d9'} />}

                            <ButtonText
                                className={`${handleSwap ? 'text-[--color-text-high]' : 'text-[--color-text-subtle]'} text-lg`}
                            >
                                {priceType === 0
                                    ? `${t('swaptrade_home_txs_buy')}`
                                    : `${t('swaptrade_home_txs_sell')}`}
                            </ButtonText>
                        </Button>
                    </VStack>
                </Animated.View>
                <Animated.View style={{ flex: 1, minHeight: height - 100 }}>
                    <TabView tabs={routes} />
                </Animated.View>
            </Animated.ScrollView>
        </View>
    )
}

export default SpotStocks
