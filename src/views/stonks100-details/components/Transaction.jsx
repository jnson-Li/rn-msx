import { View, Text, TouchableOpacity, Platform } from 'react-native'
import { useState, useRef, useEffect, useContext, useCallback, memo, useMemo } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import Icon from '@/components/Icon'
import { useTranslation } from 'react-i18next'
import ButtonTabs from '@/components/ButtonTabs'
import { useNavigation } from '@react-navigation/core'
import {
    Actionsheet,
    ActionsheetContent,
    ActionsheetItem,
    ActionsheetItemText,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
    ActionsheetBackdrop,
} from '@/components/ui/actionsheet'
import { Checkbox, CheckboxIndicator, CheckboxLabel, CheckboxIcon } from '@/components/ui/checkbox'
import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'
import myStonks from '@/assets/images/chain-logo/iconbg.png'
import { CheckIcon } from '@/components/ui/icon'
import { Image } from 'expo-image'
import { AlertContext } from '@/layout/AlertContext'
import SearchStonksList from '@/views/home/components/SearchStonksList'
import SkeletonLoading from 'expo-skeleton-loading'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { stockTrade, stockMyAcctPos, queryUsStocksList, isTrade } from '@/api/us-trade.js'
import crashlytics, { log } from '@react-native-firebase/crashlytics'
import USDT from '@/assets/images/chain-logo/USDT.png'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import Separator from '@/components/Separator'
import { setMyAcctPosList } from '@/store/slices/dealslices'
// import { setIsKyc } from '@/store/slices/userslices'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { setStonksTermsConfirmation } from '@/store/slices/auth-slice.js'
// import IdVerificationModal from '@/views/stonks100-details/components/IdVerificationModal'
import { useSelector, useDispatch } from 'react-redux'
import BigNumber from 'bignumber.js'
import TermsOfUseModal from '@/views/stonks100-details/components/TermsOfUseModal'
import CountDown from '@/views/stonks100-details/components/CountDown'
import { useLocalAuth } from '@/hooks/useLocalAuth'
import AlignAndroidText from '@/components/AlignAndroidText'
import { useToast } from '@/hooks/useToast.jsx'
import { emitter } from '@/utils/bus.js'

const Transaction = memo(({ currentUS }) => {
    const navigation = useNavigation()
    const dispatch = useDispatch()
    const { showAlert } = useContext(AlertContext)
    const { t, i18n } = useTranslation()
    const [legalTenderObj, setLegalTenderObj] = useState({}) // 法币对象
    const [priceType, setPriceType] = useState(0)
    const [isSwapped, setIsSwapped] = useState(false)
    const { stonksTermsConfirmation } = useSelector((state) => state.auth)
    const { authentication, hasHardwareSupportVal, isEnrolledVal } = useLocalAuth()
    const { biometricIdentification, isLoggedIn, theme } = useSelector((state) => state.user)
    const toast = useToast()
    const { requireLogin } = useRequireLogin()
    const topOffset = useSharedValue(0)
    const bottomOffset = useSharedValue(0)
    const [ExchangeDistance, setExchangeDistance] = useState(166)
    const [legalTenderInput, setLegalTenderInput] = useState('') // 法币输入框
    // const [showActionsheetKYC, setShowActionsheetKYC] = useState(false)
    const [termsOfUsModel, setTermsOfUsModel] = useState(false)
    const [searchListModel, setSearchListModel] = useState(false)
    const [showRateModal, setShowRateModal] = useState(false) // 是否展示汇率弹窗
    const [notUsTradeTime, setNotUsTradeTime] = useState(false) // 是否在交易时间内
    const [usSharesObj, setUsSharesObj] = useState({ symbol: '' }) // 美股提供默认值
    const [priceLimitInput, setPriceLimitInput] = useState('') // 价格限制输入框
    const [usSharesInput, setUsSharesInput] = useState('') // 美股输入框
    const [countdown, setCountdown] = useState() // 添加倒计时状态
    const [buyLoading, setBuyLoading] = useState(false) // 是否在交易时间内
    const [hasSymbol, setHasSymbol] = useState(false)

    const timerAccectRef = useRef(null) // 定时器引用

    // const KYCOpen = useCallback(() => {
    //     setShowActionsheetKYC(true)
    // }, [])
    // const KYCOClose = useCallback(() => {
    //     setShowActionsheetKYC(false)
    // }, [])
    const termsOfUsModelOpen = useCallback(() => {
        setTermsOfUsModel(true)
    }, [])
    const termsOfUsModelClose = useCallback(() => {
        setTermsOfUsModel(false)
    }, [])
    const searchListModelOpen = useCallback(() => {
        setSearchListModel(true)
    }, [])
    const searchListModelClose = useCallback(() => {
        setSearchListModel(false)
    }, [])

    const handleSwap = useMemo(() => {
        if (priceType == 1) {
            return stonksTermsConfirmation
        } else {
            return stonksTermsConfirmation && !notUsTradeTime
        }
    }, [isLoggedIn, priceType, notUsTradeTime, stonksTermsConfirmation])
    // console.log(
    //     '[ handleSwap ] >',
    //     handleSwap,
    //     isLoggedIn,
    //     priceType,
    //     notUsTradeTime,
    //     stonksTermsConfirmation,
    // )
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

    const getIsTrade = async () => {
        const res = await isTrade()
        if (res.extra.code == 0) {
            setNotUsTradeTime(!res.data.isTrade)
            if (res.data.startTradeTime && !res?.data?.isTrade) {
                setCountdown(res.data.startTradeTime)
            }
        }
    }

    const getQueryUsStocksList = () => {
        setUsSharesInput('')
        setLegalTenderInput('')

        // if (detailInfo.symbol) {
        //     setUsSharesObj(detailInfo)
        //     return
        // }
        // const res = await queryUsStocksList({
        //     pageSize: 10,
        //     page: 1,
        // })
        // setUsSharesObj(res.data.data[0])
        // dispatch(setAllUsSharesList(res.data.data))
    }

    // console.log('[ usSharesInput ] >', usSharesInput)

    const handlepriceLimitInput = (value) => {
        const reg = /^\d*(\.\d{0,9})?$/
        console.log('[ isSwapped] >', isSwapped)
        if (reg.test(value)) {
            setPriceLimitInput(value)
            if (isSwapped) {
                if (usSharesInput <= 0) return
                let bigNumberLegalTender = BigNumber(usSharesInput)
                    .times(priceType === 1 ? value || usSharesObj.price : usSharesObj.price)
                    .toFixed(9)
                    .replace(/\.?0+$/, '')
                setLegalTenderInput(bigNumberLegalTender)
            } else {
                if (legalTenderInput <= 0) return
                let bigNumberSharesInput = BigNumber(legalTenderInput)
                    .div(priceType === 1 ? value || usSharesObj.price : usSharesObj.price)
                    .toFixed(9)
                    .replace(/\.?0+$/, '')
                setUsSharesInput(bigNumberSharesInput)
            }
        }
    }

    const handleLegalTenderInput = (value) => {
        // console.log('[ value ] >', value)
        const reg = /^\d*(\.\d{0,9})?$/
        if (reg.test(value)) {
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
        const reg = /^\d*(\.\d{0,9})?$/
        if (reg.test(value)) {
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

    const handleMaxUSAmount = () => {
        // 卖出最大美股
        if (!usSharesObj.price) {
            return
        }
        setUsSharesInput(usSharesObj.useBalance || '')
        if (usSharesObj.useBalance > 0) {
            let bigNumberSharesInput = BigNumber(usSharesObj.useBalance)
                .multipliedBy(
                    priceType === 1 ? priceLimitInput || usSharesObj.price : usSharesObj.price,
                )
                .toFixed(9)
                .replace(/\.?0+$/, '')
            setLegalTenderInput(bigNumberSharesInput)
        } else {
            setLegalTenderInput('')
        }
    }

    useEffect(() => {
        getIsTrade()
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

    const handlePlaceOrder = () => {
        requireLogin(
            async () => {
                if (!stonksTermsConfirmation) {
                    showAlert(t('terms_and_conditions_notice'), { type: 'warning' })
                    setBuyLoading(false)
                    return
                }
                // if (biometricIdentification) authentication()
                crashlytics().log('买入现货美股')
                try {
                    setBuyLoading(true)
                    // 登录
                    // const result = await handleWalletAuth()
                    // if (!result) {
                    //     setBuyLoading(false)
                    //     return
                    // }
                    // const resKYC = await queryKycStatus()
                    // console.log('[ resKYC ] >', resKYC)

                    // if (resKYC.extra.code == 0 && [1, 2, 3].includes(resKYC.data)) {
                    //     switch (resKYC.data) {
                    //         case 1:
                    //             setBuyLoading(false)
                    //             setStatusKYC('pending')
                    //             KYCOpen()
                    //             return // 添加return阻止后续代码执行
                    //         case 3:
                    //             setBuyLoading(false)
                    //             setStatusKYC('unpass')
                    //             KYCOpen()
                    //             dispatch(setIsKyc(false))
                    //             return // 添加return阻止后续代码执行
                    //         default:
                    //             dispatch(setIsKyc(true))
                    //             break
                    //     }
                    // } else {
                    //     // 未开始审核，显示上传界面
                    //     setBuyLoading(false)
                    //     setStatusKYC('home')
                    //     KYCOpen()
                    //     return
                    // }

                    if (!usSharesInput) {
                        setBuyLoading(false)
                        toast.show({
                            message: t('stonks_trade_input_us_stock_quantity'),
                            type: 'error',
                        })
                        console.log('[ stonks_trade_input_us_stock_quantity ] >')
                        return
                    }
                    if (priceType === 1 && !priceLimitInput) {
                        setBuyLoading(false)
                        toast.show({
                            message: t('stonks_trade_input_price'),
                            type: 'error',
                        })
                        console.log('[ stonks_trade_input_price ] >')
                        return
                    }
                    const res = await stockTrade({
                        symbol: usSharesObj.symbol,
                        side: isSwapped ? 'SELL' : 'BUY',
                        price: priceType === 1 ? priceLimitInput || usSharesObj.price : 0,
                        vol: isSwapped ? usSharesInput : 0,
                        amt: isSwapped ? 0 : Number(legalTenderInput),
                        entrustType: priceType === 0 ? 2 : 1, // 委托类型：1 limit，2 market
                    })
                    console.log('[ 现货交易返回 ] >', res)
                    if (res.extra.code == 0) {
                        toast.show({
                            message: t('swaptrade_orders_text_details_success'),
                            type: 'success',
                        })
                        emitter.emit('DEALS_DONE')

                        handleLegalTenderInput('')
                        getStockMyAcctPos()
                    } else {
                        toast.show({
                            message: res.extra.msg,
                            type: 'error',
                        })
                    }
                } catch (error) {
                    console.error('股票交易错误', error)
                    crashlytics().recordError(error)
                } finally {
                    setBuyLoading(false)
                }
            },
            { stack: 'Stonks100Details' },
        )
    }
    // console.log('[ detailInfo11111111 ] >', currentUS, usSharesObj)
    // const getStockDetail = async () => {
    //     try {
    //         const res = await queryUsStocksDetail(symbol, { lang: i18n.language })
    //         if (res.code == 0) {
    //             setDetailInfo(res.data)
    //             getFavoriteCheck()
    //         }
    //         setBaseTotalSupply(await getBaseTotalSupply(res.data.contract))
    //     } catch (error) {
    //         console.error('Error fetching stock details:', error)
    //     } finally {
    //     }
    // }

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
    return (
        <View
            style={{ flex: 1, marginTop: 16 }}
            className="bg-[--bg-color] px-4 text-[--color-text] "
        >
            <KeyboardAwareScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ flexGrow: 1 }}
                enableOnAndroid={true}
                extraHeight={100}
                keyboardShouldPersistTaps="handled"
                enableAutomaticScroll={true}
            >
                <VStack className="w-full rounded-2xl  border-[--color-border-line] border p-4 pb-20">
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
                                        {(isSwapped
                                            ? usSharesObj?.balance
                                            : legalTenderObj?.useBalance) || 0.0}
                                    </Text>
                                    <TouchableOpacity
                                        onPress={() =>
                                            isSwapped ? handleMaxUSAmount() : handleMaxAmount()
                                        }
                                    >
                                        <Text
                                            className="text-[--sys-tertiary-tertiary-500]"
                                            style={{
                                                textAlign: 'center',
                                                includeFontPadding: false,
                                                textAlignVertical: 'bottom',
                                                height: 18,
                                                fontSize: 14,
                                            }}
                                        >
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
                                                marginRight: 6,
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
                                            className="text-[--color-text] px-0 text-[24px] font-[600]"
                                            placeholderTextColor="#afafaf"
                                            placeholder="0.0"
                                            keyboardType="numeric"
                                            textAlign="right"
                                            value={legalTenderInput}
                                            onChangeText={(text) => handleLegalTenderInput(text)}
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
                                                className="text-[--color-text] px-0 text-[24px] font-[600]"
                                                placeholderTextColor="#afafaf"
                                                placeholder="0.0"
                                                keyboardType="numeric"
                                                onChangeText={(val) => handlepriceLimitInput(val)}
                                                value={priceLimitInput}
                                            />
                                        </Input>
                                        <Text className="text-[--color-text] font-[600] text-[18px]">
                                            USD
                                        </Text>
                                    </HStack>
                                    <Text className="text-[--color-text-subtle]">
                                        ${priceLimitInput || usSharesObj.price || 0.0}
                                    </Text>
                                </View>
                            )}

                            <TouchableOpacity
                                style={{
                                    transform: [{ translateY: -9 }],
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
                                <Icon size={18} className=" text-[--color-text]" icon="&#xe656;" />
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
                                        disabled={isSwapped}
                                        onPress={() => {
                                            searchListModelOpen()
                                        }}
                                    >
                                        <Image
                                            source={myStonks}
                                            style={{
                                                marginLeft: 5,
                                                marginRight: 3,
                                                width: 32,
                                                height: 32,
                                                borderRadius: 20,
                                            }}
                                            contentFit="contain"
                                        />
                                        {!hasSymbol ? (
                                            <>
                                                <Text
                                                    className={`${isSwapped ? 'text-[--color-text-subtle-weak]' : 'text-[--color-text]'} text-[18px] font-semibold`}
                                                >
                                                    {usSharesObj.symbol + '.M'}
                                                </Text>
                                                <Icon
                                                    size={22}
                                                    className={`${isSwapped ? 'text-[--color-text-subtle-weak]' : 'text-[--color-text]'}`}
                                                    icon="&#xe62a;"
                                                />
                                            </>
                                        ) : (
                                            <SkeletonLoading
                                                background={
                                                    theme === 'light' ? '#d9d9d9' : '#555555'
                                                }
                                                highlight={
                                                    theme === 'light' ? '#ffffff' : '#666666'
                                                }
                                            >
                                                <View className="w-28 h-5 bg-[--color-background-primary100] rounded"></View>
                                            </SkeletonLoading>
                                        )}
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
                                            className="text-[--color-text] px-0 text-[24px] font-[600]"
                                            placeholderTextColor="#afafaf"
                                            placeholder="0.0"
                                            keyboardType="numeric"
                                            textAlign="right"
                                            value={usSharesInput}
                                            onChangeText={(text) => handleUsSharesInput(text)}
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
                                        <Text className="text-[--color-text] font-[500]">
                                            {' '}
                                            1 USDT ≈{' '}
                                            {BigNumber(1)
                                                .div(usSharesObj.price)
                                                .toFixed(4)
                                                .replace(/\.?0+$/, '')}{' '}
                                            {usSharesObj.symbol + '.M'}
                                        </Text>
                                    ) : (
                                        <Text className="text-[--color-text] font-[500]">
                                            {' '}
                                            1 {usSharesObj.symbol + '.M'} ≈ {usSharesObj.price} USDT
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
                            <Icon size={20} className="text-[#FDBE54]" icon="&#xe601;" />
                            <View className=" flex flex-col gap-[4px]" style={{ flexShrink: 1 }}>
                                <Text className="font-[500] text-[--color-text]">{`${t('stonks_outside_trading_hours')}`}</Text>
                                <View
                                    className="font-[500] flex-row flex-wrap items-center"
                                    style={{ flexShrink: 1 }}
                                >
                                    <Text className="mr-[8px] text-[--color-text]">
                                        {t('stonks_market_countdown_open')}:
                                    </Text>
                                    <CountDown times={countdown} />
                                </View>
                                <Text className="text-[--color-text]">{`${t('stonks_next_trading_session')}`}</Text>
                            </View>
                        </View>
                    )}
                    <Button
                        className={`w-full h-14 rounded-full my-4 px-4 ${!handleSwap ? 'bg-[--color-text-weak]' : 'bg-[--color-text]'} items-center justify-center`}
                        onPress={() => {
                            handlePlaceOrder()
                        }}
                        disabled={!handleSwap || buyLoading}
                    >
                        {buyLoading && <ButtonSpinner color={'#d9d9d9'} />}

                        <ButtonText
                            className={`${handleSwap ? 'text-[--color-text-high]' : 'text-[--color-text-subtle]'} text-lg`}
                        >
                            {!isSwapped
                                ? `${t('swaptrade_home_txs_buy')}  ${usSharesObj?.symbol ? `${usSharesObj.symbol}.M` : ''}`
                                : `${t('swaptrade_home_txs_sell')}  ${usSharesObj?.symbol ? `${usSharesObj.symbol}.M` : ''}`}
                        </ButtonText>
                    </Button>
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
                            <CheckboxIndicator className="bg-[#fff]">
                                <CheckboxIcon as={CheckIcon} />
                            </CheckboxIndicator>
                        </Checkbox>
                        <TouchableOpacity
                            onPress={() => termsOfUsModelOpen()}
                            style={{ flexShrink: 1 }}
                        >
                            <AlignAndroidText className="text-[--color-text]">
                                {t('stonks_terms_confirmation')}
                            </AlignAndroidText>
                        </TouchableOpacity>
                    </HStack>
                </VStack>
                <View className="w-full h-20"></View>
            </KeyboardAwareScrollView>
            <Actionsheet
                isOpen={searchListModel}
                snapPoints={[80]}
                onClose={() => searchListModelClose()}
            >
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="items-center justify-between w-full">
                            <Text className="text-[--color-text] text-[16px] font-[500]">RAW</Text>
                        </HStack>

                        <Separator />

                        <SearchStonksList navigation={navigation} close={searchListModelClose} />
                    </View>
                </ActionsheetContent>
            </Actionsheet>
            <Actionsheet
                isOpen={termsOfUsModel}
                snapPoints={[80]}
                onClose={() => termsOfUsModelClose()}
            >
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="items-center justify-between w-full px-4">
                            <Text className="text-[16px] text-[--color-text] font-[500]">
                                {t('stonks_terms_title')}
                            </Text>
                            {/* <TouchableOpacity onPress={() => termsOfUsRefClose()}>
                                    <Icon
                                        size={20}
                                        className=" text-[--color-text]"
                                        icon="&#xe63e;"
                                    />
                                </TouchableOpacity> */}
                        </HStack>
                        <Separator />
                        <TermsOfUseModal />
                    </View>
                </ActionsheetContent>
            </Actionsheet>
            {/* <Actionsheet isOpen={showActionsheetKYC} snapPoints={[80]} onClose={() => KYCOClose()}>
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="items-center justify-between w-full">
                            {statusKYC == 'home' ? (
                                <Text className="text-[16px] font-[500]">
                                    {t('stonks_identity_verification')}
                                </Text>
                            ) : (
                                statusKYC !== 'pending' && (
                                    <TouchableOpacity onPress={() => setStatusKYC('home')}>
                                        <Icon
                                            size={24}
                                            className=" text-[--color-text]"
                                            icon="&#xe623;"
                                        />
                                    </TouchableOpacity>
                                )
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
                        <IdVerificationModal
                            statusKYC={statusKYC}
                            setType={setStatusKYC}
                            close={() => KYCOClose()}
                        />
                    </View>
                </ActionsheetContent>
            </Actionsheet> */}
        </View>
    )
})

export default Transaction
