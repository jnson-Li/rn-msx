import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { useState, useRef, useEffect, useContext } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
import Icon from '@/components/Icon'
import { useTranslation } from 'react-i18next'
import ButtonTabs from '@/components/ButtonTabs'
import { useNavigation } from '@react-navigation/core'
import { Checkbox, CheckboxIndicator, CheckboxLabel, CheckboxIcon } from '@/components/ui/checkbox'
import { CheckIcon } from '@/components/ui/icon'
import { Image } from 'expo-image'
import { AlertContext } from '@/layout/AlertContext'
import syonksLogo from '@/assets/images/chain-logo/logo.png'
import SkeletonLoading from 'expo-skeleton-loading'
import { formatNumber, addressAbbreviationOther } from '@/utils/utils.js'
import {
    stockTrade,
    stockMyAcctPos,
    queryUsStocksList,
    isTrade,
    queryKycStatus,
} from '@/api/us-trade.js'
import DismissKeyboard from '@/components/DismissKeyboard'
import USDT from '@/assets/images/chain-logo/USDT.png'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import BottomCard from '@/components/BottomCard'
import Separator from '@/components/Separator'
import SearchList from './components/SearchList'
import { setMyAcctPosList, setAllUsSharesList, setCurrentAmount } from '@/store/slices/homeslices'
import { setStonksTermsConfirmation } from '@/store/slices/auth-slice.js'
import IdVerificationModal from './components/IdVerificationModal'
import { useSelector, useDispatch } from 'react-redux'
import BigNumber from 'bignumber.js'
import TermsOfUseModal from './components/TermsOfUseModal'
import { setKYCstate } from '@/store/slices/homeslices'

const Stonks100Details = ({ route }) => {
    const navigation = useNavigation()
    const dispatch = useDispatch()
    const { showAlert } = useContext(AlertContext)
    const detailInfo = route.params
    const { t, i18n } = useTranslation()
    const [legalTenderObj, setLegalTenderObj] = useState({}) // 法币对象
    const [priceType, setPriceType] = useState(0)
    const [isSwapped, setIsSwapped] = useState(false)
    const { allUsSharesList } = useSelector((state) => state.home)
    const { stonksTermsConfirmation } = useSelector((state) => state.auth)

    const topOffset = useSharedValue(0)
    const bottomOffset = useSharedValue(0)
    const [ExchangeDistance, setExchangeDistance] = useState(166)
    const [isAuthenticated, setisAuthenticated] = useState(true)

    const [legalTenderInput, setLegalTenderInput] = useState('') // 法币输入框
    const [searchValue, setSearchValue] = useState(null) // 搜索的值
    const [isExchange, setIsExchange] = useState(false) // 是否交换 false 是买 true 是卖
    const [showRateModal, setShowRateModal] = useState(false) // 是否展示汇率弹窗
    const [notUsTradeTime, setNotUsTradeTime] = useState(false) // 是否在交易时间内
    const [usSharesObj, setUsSharesObj] = useState({ symbol: '' }) // 提供默认值
    const [priceLimitInput, setPriceLimitInput] = useState('') // 价格限制输入框
    const [usSharesInput, setUsSharesInput] = useState('') // 美股输入框
    const [countdown, setCountdown] = useState({ hours: 0, minutes: 0, seconds: 0 }) // 添加倒计时状态
    const [buyLoading, setBuyLoading] = useState(false) // 是否在交易时间内
    const [statusKYC, setStatusKYC] = useState('')
    const [openkycModal, setOpenkycModal] = useState(false)
    const { KYCstate } = useSelector((state) => state.home)

    const KYCRef = useRef(null)
    const timerRef = useRef(null) // 定时器引用
    const timerAccectRef = useRef(null) // 定时器引用
    const bottomCardRef = useRef(null)
    const termsOfUsRef = useRef(null)
    // console.log('[ searchValue ] >', searchValue)
    // console.log('[ detailInfo ] >', detailInfo)
    // console.log('[ usSharesObj ] >', usSharesObj)
    const getSearchValue = (val) => {
        setUsSharesObj(val)
    }
    const handlePressOpen = () => {
        bottomCardRef.current?.open()
    }
    const handlePressclose = () => {
        bottomCardRef.current?.close()
    }
    const termsOfUsRefOpen = () => {
        termsOfUsRef.current?.open()
    }
    const termsOfUsRefClose = () => {
        termsOfUsRef.current?.close()
    }
    const KYCOpen = () => {
        KYCRef.current?.open()
    }
    const KYCClose = () => {
        KYCRef.current?.close()
    }

    const swapTexts = () => {
        topOffset.value = withTiming(isSwapped ? 0 : ExchangeDistance, { duration: 300 })
        bottomOffset.value = withTiming(isSwapped ? 0 : -ExchangeDistance, { duration: 300 })
        setIsSwapped(!isSwapped)
    }
    const swapInit = (index) => {
        if (isSwapped) {
            topOffset.value = index === 0 ? 166 : 280
            bottomOffset.value = index === 0 ? -166 : -280
        }
    }
    const topStyle = useAnimatedStyle(() => ({
        zIndex: 1,
        transform: [{ translateY: topOffset.value }],
    }))

    const bottomStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: bottomOffset.value }],
    }))
    const startCountdown = (startTime) => {
        const padZero = (num) => {
            return num.toString().padStart(2, '0')
        }

        const updateCountdown = () => {
            const now = Math.floor(Date.now() / 1000)
            const diff = startTime - now

            if (diff <= 0) {
                setCountdown({ hours: 0, minutes: 0, seconds: 0 })
                clearInterval(timerRef.current)
                timerRef.current = null

                // 使用 setTimeout 来避免在渲染周期内连续更新状态
                setTimeout(() => {
                    getIsTrade()
                }, 1000)
                return
            }

            const hours = Math.floor(diff / 3600)
            const minutes = Math.floor((diff % 3600) / 60)
            const seconds = diff % 60

            setCountdown({
                hours: padZero(hours),
                minutes: padZero(minutes),
                seconds: padZero(seconds),
            })
        }

        // 立即执行一次
        updateCountdown()

        // 清除之前的定时器
        if (timerRef.current) {
            clearInterval(timerRef.current)
            timerRef.current = null
        }

        // 设置新的定时器
        timerRef.current = setInterval(updateCountdown, 1000)
    }

    const getIsTrade = async () => {
        const res = await isTrade()
        // console.log('[ isTraderes ] >', res)
        if (res.extra.code == 0) {
            setNotUsTradeTime(!res.data.isTrade)
            if (res.data.startTradeTime && !res?.data?.isTrade) {
                startCountdown(res.data.startTradeTime)
            }
        }
    }

    const getQueryUsStocksList = async () => {
        const res = await queryUsStocksList({
            pageSize: 200,
            page: 1,
        })
        if (detailInfo.symbol) {
            const filterData = res.data.data.filter((item) => item.symbol == detailInfo.symbol)
            if (filterData.length > 0) {
                // console.log('[ getQueryUsStocksList ] >', filterData)
                setUsSharesObj(filterData[0])
            }
        } else {
            setUsSharesObj(res.data.data[0])
        }
        dispatch(setAllUsSharesList(res.data.data))
    }

    // console.log('[ usSharesInput ] >', usSharesInput)

    const handlepriceLimitInput = (value) => {
        const reg = /^\d+(\.\d{0,9})?$/
        if (value !== '' || reg.test(value)) {
            setPriceLimitInput(value)
        }
    }

    const handleLegalTenderInput = (value) => {
        console.log('[ value ] >', value)
        const reg = /^\d+(\.\d{0,9})?$/
        if (value === '' || reg.test(value)) {
            setLegalTenderInput(value) // 法币输入框
            if (value) {
                let bigNumberSharesInput = BigNumber(value)
                    .div(priceType === 1 ? priceLimitInput || usSharesObj.price : usSharesObj.price)
                    .toFixed(9)
                    .replace(/\.?0+$/, '')
                setUsSharesInput(bigNumberSharesInput || '')
            } else {
                setUsSharesInput('')
            }
        }
    }

    const handleUsSharesInput = (value) => {
        const reg = /^\d+(\.\d{0,9})?$/
        if (value === '' || reg.test(value)) {
            setUsSharesInput(value || '') // 美股输入框
            if (value) {
                let bigNumberLegalTender = BigNumber(value)
                    .times(
                        priceType === 1 ? priceLimitInput || usSharesObj.price : usSharesObj.price,
                    )
                    .toFixed(9)
                    .replace(/\.?0+$/, '')
                setLegalTenderInput(bigNumberLegalTender)
            } else {
                setLegalTenderInput('')
            }
        }
    }

    const handleMaxAmount = () => {
        if (!usSharesObj.price) {
            return
        }
        setLegalTenderInput(legalTenderObj.useBalance)
        if (legalTenderObj.useBalance > 0) {
            let bigNumberSharesInput = BigNumber(legalTenderObj.useBalance)
                .div(priceType === 1 ? priceLimitInput || usSharesObj.price : usSharesObj.price)
                .toFixed(9)
                .replace(/\.?0+$/, '')
            setUsSharesInput(bigNumberSharesInput || '')
        } else {
            setUsSharesInput('')
        }
    }

    useEffect(() => {
        if (isAuthenticated && usSharesObj.symbol) {
            getStockMyAcctPos()
            timerAccectRef.current = setInterval(() => {
                getStockMyAcctPos()
            }, 8000)
        }
        return () => {
            if (timerAccectRef.current) {
                clearTimeout(timerAccectRef.current)
                timerAccectRef.current = null
            }
        }
    }, [isAuthenticated, usSharesObj.symbol])
    useEffect(() => {
        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current)
            }
        }
    }, [])
    useEffect(() => {
        getQueryUsStocksList()
        getIsTrade()
    }, [detailInfo.symbol])
    const tabs = [
        t('commonall_enterfield_btn_trade'),
        t('commonall_resultpage_title_details'),
        t('stonks_summary'),
        t('stonks_about'),
    ]

    const handlePlaceOrder = async () => {
        console.log('[ kkkkk ] >')
        setBuyLoading(true)
        // 登录
        // const result = await handleWalletAuth()
        // if (!result) {
        //     setBuyLoading(false)
        //     return
        // }
        const resKYC = await queryKycStatus()
        console.log('[ resKYC ] >', resKYC)

        if (resKYC.extra.code == 0 && [1, 2, 3].includes(resKYC.data)) {
            switch (resKYC.data) {
                case 1:
                    setBuyLoading(false)
                    setStatusKYC('pending')
                    KYCOpen()
                    return // 添加return阻止后续代码执行
                case 3:
                    setBuyLoading(false)
                    setStatusKYC('unpass')
                    KYCOpen()
                    return // 添加return阻止后续代码执行
                default:
                    break
            }
        } else {
            // 未开始审核，显示上传界面
            setBuyLoading(false)
            setStatusKYC('')
            KYCOpen()
            return
        }

        if (!usSharesInput) {
            setBuyLoading(false)
            showAlert(t('stonks_trade_input_us_stock_quantity'))
            return
        }
        if (priceType === 1 && !priceLimitInput) {
            setBuyLoading(false)
            message.error(t('stonks_trade_input_price'))
            showAlert(t('stonks_trade_input_price'))

            return
        }
        const res = await stockTrade({
            symbol: usSharesObj.symbol,
            side: isSwapped ? 'SELL' : 'BUY',
            price: priceType === 1 ? priceLimitInput || usSharesObj.price : 0,
            vol: isSwapped ? usSharesInput : 0,
            amt: isSwapped ? 0 : Number(legalTenderInput),
            entrustType: priceType === 0 ? 1 : 2, // 委托类型：1 limit，2 market
        })
        if (res.extra.code == 0) {
            // eventBus.emit('US_TRADE_SUCCESS', {
            //     side: isSwapped ? 'SELL' : 'BUY',
            //     symbol: usSharesObj.symbol,
            //     entrustType: priceType === 1 ? 1 : 2, // 委托类型：1 limit，2 market
            // })

            showAlert(t('swaptrade_orders_text_details_success'))

            handleLegalTenderInput({
                target: {
                    value: '',
                },
            })
            getStockMyAcctPos()
        } else {
            showAlert(res.msg, 'error')
        }
        setBuyLoading(false)
    }

    const getStockMyAcctPos = async () => {
        const res = await stockMyAcctPos({
            symbol: '',
            userId: 1,
        })
        if (res.extra.code == 0) {
            let noUsdt = true
            let noUsShares = true
            res.data.items &&
                res.data.items.map((item) => {
                    if (item.symbol == 'USD' || item.symbol == 'USDT') {
                        noUsdt = false
                        setLegalTenderObj(item)
                    }
                    if (item.symbol == usSharesObj.symbol) {
                        noUsShares = false
                        setUsSharesObj(item)
                    }
                })
            if (noUsdt) {
                setLegalTenderObj({
                    symbol: 'USDT',
                    tokenKey: 'USD',
                    balance: '0',
                    pnlAmt: '0',
                    pnlRatio: '0',
                    price: '1',
                    amtTotal: '0',
                    dayclose: '0',
                })
            }
            if (noUsShares) {
                setUsSharesObj((prevData) => ({
                    ...prevData,
                    balance: '0',
                    pnlAmt: '0',
                    amtTotal: '0',
                }))
            }

            dispatch(setMyAcctPosList(res.data.items))
            dispatch(
                setCurrentAmount({
                    nowAmtTotal: res.data.nowAmtTotal,
                    pnlRate: res.data.pnlRate,
                    pnlTotal: res.data.pnlTotal,
                }),
            )
        }
    }
    return (
        <View style={{ flex: 1 }} className="bg-[--bg-color] text-[--color-text] ">
            <DismissKeyboard>
                <ScrollView
                    automaticallyAdjustKeyboardInsets={true}
                    showsVerticalScrollIndicator={false}
                >
                    <View className="w-full px-4">
                        <HStack className="items-center justify-between mb-4">
                            <HStack className="items-center justify-between gap-1">
                                <View className="flex-row items-center justify-center rounded-[4] p-1 border border-[--color-text-subtle-weak] border-solid">
                                    <Icon size={18} color="--color-text" icon="&#xe603;" />
                                </View>
                                {detailInfo.name && detailInfo.symbol ? (
                                    <VStack className="items-start gap-2">
                                        <View className="flex-row items-center">
                                            <Text className="px-2 text-[--color-text-subtle]">
                                                {`${
                                                    (i18n.language == 'zh'
                                                        ? detailInfo.name_zh
                                                        : detailInfo.name) + ' - MyStonks'
                                                }`}
                                            </Text>
                                            <Icon
                                                size={16}
                                                className="text-[--color-text-subtle]"
                                                icon="&#xe624;"
                                            />
                                        </View>
                                        <View className="flex-row items-center">
                                            <Text className="text-[20px] font-bold text-[--color-text] px-2">
                                                {`${detailInfo.symbol + '.M'}`}
                                            </Text>
                                        </View>
                                    </VStack>
                                ) : (
                                    <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                        <VStack className="items-start gap-2">
                                            <View className="w-28 h-3 bg-[--color-background-primary100] rounded"></View>
                                            <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                                        </VStack>
                                    </SkeletonLoading>
                                )}
                            </HStack>
                            <VStack className="items-end gap-2">
                                {detailInfo.price !== undefined ? (
                                    <Text className="text-[--color-text] font-semibold text-[16px]">
                                        {'$' + detailInfo.price}
                                    </Text>
                                ) : (
                                    <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                        <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                                    </SkeletonLoading>
                                )}
                                {detailInfo.todaysChange !== undefined &&
                                detailInfo.todaysChangePerc !== undefined ? (
                                    <Text
                                        className={`font-[500] ${
                                            detailInfo.todaysChange !== undefined &&
                                            detailInfo.todaysChange < 0
                                                ? 'text-[--color-text-down]'
                                                : 'text-[--color-text-up]'
                                        }`}
                                    >
                                        {`${
                                            detailInfo.todaysChange < 0
                                                ? '-$' +
                                                  formatNumber(Math.abs(detailInfo.todaysChange))
                                                : '$' + formatNumber(detailInfo.todaysChange)
                                        } (${formatNumber(detailInfo.todaysChangePerc, 2) + '%'})`}
                                    </Text>
                                ) : (
                                    <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                        <View className="w-16 h-4 bg-[--color-background-primary100] rounded"></View>
                                    </SkeletonLoading>
                                )}
                            </VStack>
                        </HStack>
                        <TopTabs tabs={tabs}>
                            <VStack className="w-full rounded-2xl  border-[--color-border-line] border p-4">
                                <ButtonTabs
                                    type="black"
                                    options={[
                                        t('swaptrade_modal_dialog_option_market'),
                                        t('swaptrade_top_tab_limit'),
                                    ]}
                                    onChange={(index) => {
                                        setPriceType(index)
                                        setExchangeDistance(index === 0 ? 166 : 280)
                                        swapInit(index)
                                    }}
                                />
                                <VStack className="w-full ">
                                    <VStack className="px-4 py-8 mt-4 rounded-lg bg-[--color-background-primary50]">
                                        <HStack className="items-center justify-between w-full">
                                            <HStack className="relative items-center mb-8">
                                                <Text className="text-[--color-text-subtle] text-[14px]">
                                                    {t('stonks_from')}
                                                </Text>
                                            </HStack>
                                            <HStack className="items-center gap-1">
                                                <Icon
                                                    size={16}
                                                    className=" text-[--color-text-subtle]"
                                                    icon="&#xe610;"
                                                />
                                                <Text className="text-[--color-text-subtle] text-[14px]">
                                                    {legalTenderObj?.useBalance || 0.0}
                                                </Text>
                                                <TouchableOpacity
                                                    onPress={() => {
                                                        handleMaxAmount()
                                                    }}
                                                >
                                                    <Text className="text-[--sys-tertiary-tertiary-500] text-[14px]">
                                                        {t('commonall_enterfield_btn_max')}
                                                    </Text>
                                                </TouchableOpacity>
                                            </HStack>
                                        </HStack>
                                        <Animated.View style={topStyle}>
                                            <HStack className="items-center justify-between w-full">
                                                <HStack className="items-center">
                                                    <Image
                                                        source={USDT}
                                                        style={{
                                                            marginLeft: 5,
                                                            marginRight: 3,
                                                            width: 32,
                                                            height: 32,
                                                            borderRadius: 20,
                                                        }}
                                                        contentFit="contain"
                                                    />
                                                    <Text className="text-[--color-text] text-[20px] font-semibold">
                                                        USD
                                                    </Text>
                                                </HStack>
                                                <Input
                                                    className=" flex-1 h-16 border-0 bg-[transparent] "
                                                    variant="outline"
                                                    size="md"
                                                    isDisabled={false}
                                                    isInvalid={false}
                                                    isReadOnly={false}
                                                >
                                                    <InputField
                                                        className="text-[--color-text-subtle] px-0 text-[24px] font-[600]"
                                                        placeholderTextColor="#afafaf"
                                                        placeholder="0.0"
                                                        keyboardType="numeric"
                                                        textAlign="right"
                                                        value={legalTenderInput}
                                                        onChangeText={(text) =>
                                                            handleLegalTenderInput(text)
                                                        }
                                                    />
                                                </Input>
                                            </HStack>
                                        </Animated.View>
                                        {priceType == 1 && (
                                            <View className="mt-[14px]">
                                                <Text className="text-[--color-text-subtle] text-[14px]">
                                                    {t('stonks_trading_target_price')}
                                                </Text>
                                                <HStack className="items-center justify-between mt-[10px]">
                                                    <Input
                                                        className=" w-[220px] h-16 border-0 bg-[transparent] "
                                                        variant="outline"
                                                        size="md"
                                                        isDisabled={false}
                                                        isInvalid={false}
                                                        isReadOnly={false}
                                                    >
                                                        <InputField
                                                            className="text-[--color-text-subtle] px-0 text-[24px] font-[600]"
                                                            placeholderTextColor="#afafaf"
                                                            placeholder="0.0"
                                                            keyboardType="numeric"
                                                            onChangeText={(val) =>
                                                                handlepriceLimitInput(val)
                                                            }
                                                            value={priceLimitInput}
                                                        />
                                                    </Input>
                                                    <Text className="text-[--color-text] font-[600] text-[18px]">
                                                        USD
                                                    </Text>
                                                </HStack>
                                                <Text className="text-[--color-text-subtle]">
                                                    ${priceLimitInput || usSharesObj.price}
                                                </Text>
                                            </View>
                                        )}

                                        <TouchableOpacity
                                            style={{
                                                transform: [{ translateX: -9 }, { translateY: -9 }],
                                                position: 'absolute',
                                                bottom: -30,
                                                left: '50%',
                                                zIndex: 2,
                                            }}
                                            className="w-9 h-9 bg-[--bg-color] rounded-full items-center justify-center"
                                            onPress={() => {
                                                swapTexts()
                                                setLegalTenderInput('')
                                                setUsSharesInput('')
                                            }}
                                        >
                                            <Icon
                                                size={18}
                                                className=" text-[--color-text]"
                                                icon="&#xe656;"
                                            />
                                        </TouchableOpacity>
                                    </VStack>
                                    <VStack className=" px-4 py-8  mt-4 rounded-lg bg-[--color-background-primary50]">
                                        <HStack className="items-center justify-between w-full">
                                            <HStack className="relative items-center mb-8">
                                                <Text className="text-[--color-text-subtle] text-[14px]">
                                                    {t('stonks_to')}
                                                </Text>
                                            </HStack>
                                        </HStack>

                                        <Animated.View style={bottomStyle}>
                                            <HStack className="items-center justify-between w-full">
                                                <TouchableOpacity
                                                    className="flex-row items-center gap-1"
                                                    onPress={() => {
                                                        handlePressOpen()
                                                    }}
                                                >
                                                    <Image
                                                        source={syonksLogo}
                                                        style={{
                                                            marginLeft: 5,
                                                            marginRight: 3,
                                                            width: 32,
                                                            height: 32,
                                                            borderRadius: 20,
                                                        }}
                                                        contentFit="contain"
                                                    />
                                                    <Text className="text-[--color-text] text-[16px] font-semibold">
                                                        {usSharesObj.symbol + '.M'}
                                                    </Text>
                                                    <Icon
                                                        size={22}
                                                        className=" text-[--color-text]"
                                                        icon="&#xe62a;"
                                                    />
                                                </TouchableOpacity>
                                                <Input
                                                    className=" flex-1 h-16 border-0 bg-[transparent] "
                                                    variant="outline"
                                                    size="md"
                                                    isDisabled={false}
                                                    isInvalid={false}
                                                    isReadOnly={false}
                                                >
                                                    <InputField
                                                        className="text-[--color-text-subtle] px-0 text-[24px] font-[600]"
                                                        placeholderTextColor="#afafaf"
                                                        placeholder="0.0"
                                                        keyboardType="numeric"
                                                        textAlign="right"
                                                        value={usSharesInput}
                                                        onChangeText={(text) =>
                                                            handleUsSharesInput(text)
                                                        }
                                                    />
                                                </Input>
                                            </HStack>
                                        </Animated.View>
                                    </VStack>
                                </VStack>
                                {/* 报价 当有金额时展示 */}
                                {legalTenderInput && (
                                    <View className="flex flex-col gap-[16px] py-[16px]">
                                        <View className="flex-row justify-between items-center text-[12px]">
                                            <Text className="text-[--color-text-subtle]">
                                                {t('commonall_enterfield_title_to')}
                                            </Text>
                                            <Text className="text-[--color-text] font-[500]">
                                                {isSwapped ? legalTenderInput : usSharesInput}{' '}
                                                {isSwapped ? 'USD' : usSharesObj.symbol + '.M'}
                                            </Text>
                                        </View>
                                        <View className="flex-row justify-between items-center text-[12px]">
                                            <Text className="text-[--color-text-subtle]">
                                                {t('swaptrade_order_info_label_price')}
                                            </Text>
                                            <View className="flex-row items-center justify-between gap-[4px]">
                                                {showRateModal ? (
                                                    <Text>
                                                        1 USDT ≈{' '}
                                                        {BigNumber(1)
                                                            .div(usSharesObj.price)
                                                            .toFixed(4)
                                                            .replace(/\.?0+$/, '')}{' '}
                                                        {usSharesObj.symbol + '.M'}
                                                    </Text>
                                                ) : (
                                                    <Text>
                                                        1 {usSharesObj.symbol + '.M'} ≈{' '}
                                                        {usSharesObj.price} USDT
                                                    </Text>
                                                )}
                                                <TouchableOpacity
                                                    className="items-center"
                                                    onPress={() => setShowRateModal(!showRateModal)}
                                                >
                                                    <Icon
                                                        size={18}
                                                        className=" text-[--color-text]"
                                                        icon="&#xe605;"
                                                    />
                                                </TouchableOpacity>
                                            </View>
                                        </View>

                                        <Text className="text-[--color-text-weak] text-[12px] ">
                                            {`${t('stonks_current_market_conditions')}`}
                                        </Text>
                                    </View>
                                )}

                                {/* 这个是在非美股交易时段的时候给个提示 */}
                                {notUsTradeTime && (
                                    <View className="flex-row items-center gap-[8px] py-[8px] px-[12px] bg-[--background-color-bg-tip] rounded-[8px] mt-[16px]">
                                        <Icon
                                            size={20}
                                            className="text-[#FDBE54]"
                                            icon="&#xe601;"
                                        />
                                        <View className="text-[--color-text-weak]">
                                            <Text className="font-[500] text-[--color-text]">{`${t('stonks_outside_trading_hours')}`}</Text>
                                            <View className="font-[500] flex-row flex-wrap items-center">
                                                <Text className="mr-[8px] text-[--color-text]">
                                                    {t('stonks_market_countdown_open')}:
                                                </Text>
                                                <View className="flex-row items-center gap-[4px] text-[14px] ">
                                                    <View className="bg-[--color-text] rounded-[6px] w-[26px] h-[20px] items-center justify-center ">
                                                        <Text className="text-[--bg-color] ">
                                                            {countdown.hours}
                                                        </Text>
                                                    </View>

                                                    <Text className="text-[18px] font-[600] text-[--color-text] relative -top-[1px]">
                                                        :
                                                    </Text>
                                                    <View className="bg-[--color-text] rounded-[6px] w-[26px] h-[20px] items-center justify-center ">
                                                        <Text className=" text-[--bg-color]">
                                                            {countdown.minutes}
                                                        </Text>
                                                    </View>

                                                    <Text className="text-[18px] font-[600]  text-[--color-text] relative -top-[1px]">
                                                        :
                                                    </Text>
                                                    <View className="bg-[--color-text] rounded-[6px] w-[26px] h-[20px] items-center justify-center ">
                                                        <Text className=" text-[--bg-color]">
                                                            {countdown.seconds}
                                                        </Text>
                                                    </View>
                                                </View>
                                            </View>
                                            <Text className="text-[--color-text]">{`${t('stonks_next_trading_session')}`}</Text>
                                        </View>
                                    </View>
                                )}
                                <TouchableOpacity
                                    className="w-full h-14 rounded-full my-4 px-4 bg-[--color-text] items-center justify-center"
                                    onPress={() => {
                                        handlePlaceOrder()
                                    }}
                                    disabled={
                                        isAuthenticated &&
                                        (!stonksTermsConfirmation ||
                                            (priceType === 0 && notUsTradeTime))
                                    }
                                >
                                    <Text className="text-[--color-text-high] text-lg">
                                        {isAuthenticated
                                            ? `${
                                                  !isSwapped
                                                      ? t(
                                                            'swaptrade_market_placeorder_btn_buy_symbol',
                                                        ).replace(
                                                            '{symbol}',
                                                            usSharesObj?.symbol
                                                                ? `${usSharesObj.symbol}.M`
                                                                : '',
                                                        )
                                                      : t(
                                                            'swaptrade_market_placeorder_btn_sell_symbol',
                                                        ).replace(
                                                            '{symbol}',
                                                            usSharesObj?.symbol
                                                                ? `${usSharesObj.symbol}.M`
                                                                : '',
                                                        )
                                              }`
                                            : t('swaptrade_general_btn_connect_wallet')}
                                    </Text>
                                </TouchableOpacity>
                                <HStack className="items-center gap-2">
                                    <Checkbox
                                        size="md"
                                        isInvalid={false}
                                        isDisabled={false}
                                        isChecked={stonksTermsConfirmation}
                                        onChange={(val) => {
                                            // setIsChecked(val)
                                            dispatch(setStonksTermsConfirmation(val))
                                        }}
                                    >
                                        <CheckboxIndicator>
                                            <CheckboxIcon as={CheckIcon} />
                                        </CheckboxIndicator>
                                    </Checkbox>
                                    <TouchableOpacity onPress={() => termsOfUsRefOpen()}>
                                        <Text className="text-[--color-text]">
                                            {t('stonks_terms_confirmation')}
                                        </Text>
                                    </TouchableOpacity>
                                </HStack>
                                <View className="w-full h-20"></View>
                            </VStack>
                            <Text>123</Text>
                        </TopTabs>
                    </View>
                    <BottomCard ref={bottomCardRef} snapPoints={['80%']}>
                        <View className="w-full">
                            <HStack className="items-center justify-between w-full px-4">
                                <Text className="text-[--color-text] text-[16px] font-[500]">
                                    Stonks100
                                </Text>
                                <TouchableOpacity onPress={() => handlePressclose()}>
                                    <Icon
                                        size={20}
                                        className=" text-[--color-text]"
                                        icon="&#xe63e;"
                                    />
                                </TouchableOpacity>
                            </HStack>
                            <Separator />

                            <SearchList
                                data={allUsSharesList}
                                getSearchValue={getSearchValue}
                                handlePressclose={handlePressclose}
                            />
                        </View>
                    </BottomCard>
                    <BottomCard ref={termsOfUsRef} snapPoints={['70%']}>
                        <View className="w-full">
                            <HStack className="items-center justify-between w-full px-4">
                                <Text className="text-[16px] font-[500]">
                                    {t('stonks_terms_title')}
                                </Text>
                                <TouchableOpacity onPress={() => termsOfUsRefClose()}>
                                    <Icon
                                        size={20}
                                        className=" text-[--color-text]"
                                        icon="&#xe63e;"
                                    />
                                </TouchableOpacity>
                            </HStack>
                            <Separator />
                            <TermsOfUseModal />
                        </View>
                    </BottomCard>
                    <BottomCard ref={KYCRef} snapPoints={['70%']}>
                        <View className="w-full">
                            <HStack className="items-center justify-between w-full px-4">
                                {KYCstate == 'home' ? (
                                    <Text className="text-[16px] font-[500]">
                                        {t('stonks_identity_verification')}
                                    </Text>
                                ) : (
                                    <TouchableOpacity onPress={() => dispatch(setKYCstate('home'))}>
                                        <Icon
                                            size={24}
                                            className=" text-[--color-text]"
                                            icon="&#xe623;"
                                        />
                                    </TouchableOpacity>
                                )}
                                <TouchableOpacity onPress={() => KYCRef.current?.close()}>
                                    <Icon
                                        size={20}
                                        className=" text-[--color-text]"
                                        icon="&#xe63e;"
                                    />
                                </TouchableOpacity>
                            </HStack>
                            <Separator />
                            <IdVerificationModal />
                        </View>
                    </BottomCard>
                </ScrollView>
            </DismissKeyboard>
        </View>
    )
}

export default Stonks100Details
