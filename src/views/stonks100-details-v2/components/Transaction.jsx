import { View, Text, Pressable, Platform, StyleSheet } from 'react-native'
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
import myStonks from '@/assets/images/chain-logo/iconbg.png'
import { CheckIcon } from '@/components/ui/icon'
import { Image } from 'expo-image'
import { AlertContext } from '@/layout/AlertContext'
import SearchStonksList from '@/views/home/components/SearchStonksList'
import SkeletonLoading from 'expo-skeleton-loading'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import {
    stockTrade,
    stockMyAcctPos,
    stockMySpotPos,
    queryKycStatus,
    isTrade,
    coAcctUsdBalance,
} from '@/api/us-trade.js'
import USDT from '@/assets/images/chain-logo/USDT.png'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import Separator from '@/components/Separator'
import { setMyAcctPosList } from '@/store/slices/dealslices'
import { setIsKyc } from '@/store/slices/userslices'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { setStonksTermsConfirmation } from '@/store/slices/auth-slice.js'
import IdVerificationModal from '@/views/stonks100-details/components/IdVerificationModal'
import { useSelector, useDispatch } from 'react-redux'
import BigNumber from 'bignumber.js'
import TermsOfUseModal from '@/views/stonks100-details/components/TermsOfUseModal'
import CountDown from '@/views/stonks100-details/components/CountDown'
import { useLocalAuth } from '@/hooks/useLocalAuth'
import AlignAndroidText from '@/components/AlignAndroidText'
import { useToast } from '@/hooks/useToast.jsx'
import { emitter } from '@/utils/bus.js'
import AppButton from '@/components/AppButton'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { formatNumberMany } from '@/utils/utils.js'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

const MARKET_EXCHANGE_DISTANCE = scaleUpVertical(200)
const LIMIT_EXCHANGE_DISTANCE = scaleUpVertical(320)

const Transaction = memo(({ currentUS, splitLayout = false }) => {
    const navigation = useNavigation()
    const dispatch = useDispatch()
    const { showAlert } = useContext(AlertContext)
    const { t, i18n } = useTranslation()
    const [legalTenderObj, setLegalTenderObj] = useState({}) // 法币对象
    const [priceType, setPriceType] = useState(0)
    const [isSwapped, setIsSwapped] = useState(false)
    const { stonksTermsConfirmation } = useSelector((state) => state.auth)
    const { authentication, hasHardwareSupportVal, isEnrolledVal } = useLocalAuth()
    const { isLoggedIn, theme } = useSelector((state) => state.user)
    const toast = useToast()
    const { requireLogin } = useRequireLogin()
    const topOffset = useSharedValue(0)
    const bottomOffset = useSharedValue(0)
    const [ExchangeDistance, setExchangeDistance] = useState(MARKET_EXCHANGE_DISTANCE)
    const [legalTenderInput, setLegalTenderInput] = useState('') // 法币输入框
    const [statusKYC, setStatusKYC] = useState('')
    const [showActionsheetKYC, setShowActionsheetKYC] = useState(false)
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
    const [coAcctBalance, setCoAcctBalance] = useState('0') // 买入余额(USD)

    const coAcctBalanceTimerRef = useRef(null)

    const timerAccectRef = useRef(null) // 定时器引用

    const KYCOpen = useCallback(() => {
        setShowActionsheetKYC(true)
    }, [])
    const KYCOClose = useCallback(() => {
        setShowActionsheetKYC(false)
    }, [])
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
    // console.log('[ 最大余额legalTenderObj ] >', legalTenderObj)
    // console.log('[ 最大余额usSharesObj ] >', usSharesObj)
    const swapTexts = () => {
        topOffset.value = withTiming(isSwapped ? 0 : ExchangeDistance, { duration: 300 })
        bottomOffset.value = withTiming(isSwapped ? 0 : -ExchangeDistance, { duration: 300 })
        setIsSwapped(!isSwapped)
    }
    const swapInit = (index) => {
        if (isSwapped) {
            topOffset.value = index === 0 ? MARKET_EXCHANGE_DISTANCE : LIMIT_EXCHANGE_DISTANCE
            bottomOffset.value = index === 0 ? -MARKET_EXCHANGE_DISTANCE : -LIMIT_EXCHANGE_DISTANCE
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
        if (res?.extra?.code === 0) {
            setNotUsTradeTime(!res.data.isTrade)
            if (res.data.startTradeTime && !res?.data?.isTrade) {
                setCountdown(res.data.startTradeTime)
            }
        }
    }

    const getCoAcctUsdBalance = async () => {
        const res = await coAcctUsdBalance()
        if (res?.extra?.code === 0) {
            setCoAcctBalance(res.data)
        }
    }

    useEffect(() => {
        if (isLoggedIn) {
            getCoAcctUsdBalance()

            coAcctBalanceTimerRef.current = setInterval(() => {
                getCoAcctUsdBalance()
            }, 5000)
        }
        return () => {
            if (coAcctBalanceTimerRef.current) {
                clearInterval(coAcctBalanceTimerRef.current)
                coAcctBalanceTimerRef.current = null
            }
        }
    }, [isLoggedIn])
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
        if (reg.test(value)) {
            setPriceLimitInput(value)
            if (isSwapped) {
                if (usSharesInput <= 0) return
                let bigNumberLegalTender = BigNumber(usSharesInput)
                    .times(priceType === 1 ? value || usSharesObj.price : usSharesObj.price)
                    .toFixed(5)
                    .replace(/\.?0+$/, '')
                setLegalTenderInput(bigNumberLegalTender)
            } else {
                if (legalTenderInput <= 0) return
                let bigNumberSharesInput = BigNumber(legalTenderInput)
                    .div(priceType === 1 ? value || usSharesObj.price : usSharesObj.price)
                    .toFixed(5)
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
                    .toFixed(5)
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
                    .toFixed(5)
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
        setLegalTenderInput(formatNumberMany(coAcctBalance))
        if (coAcctBalance > 0) {
            let bigNumberSharesInput = BigNumber(coAcctBalance)
                .div(priceType === 1 ? priceLimitInput || usSharesObj.price : usSharesObj.price)
                .toFixed(5)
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
                .toFixed(5)
                .replace(/\.?0+$/, '')
            setLegalTenderInput(bigNumberSharesInput)
        } else {
            setLegalTenderInput('')
        }
    }

    const handlePlaceOrder = () => {
        requireLogin(
            async () => {
                if (!stonksTermsConfirmation) {
                    showAlert(t('terms_and_conditions_notice'), { type: 'warning' })
                    setBuyLoading(false)
                    return
                }
                // if (biometricIdentification) authentication()
                try {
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
                        setStatusKYC('home')
                        KYCOpen()
                        return
                    }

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
                } finally {
                    setBuyLoading(false)
                }
            },
            { stack: 'Stonks100Details' },
        )
    }

    const orderButtonLabel = !isSwapped
        ? `${t('swaptrade_home_txs_buy')}  ${usSharesObj?.symbol ? `${usSharesObj.symbol}.M` : ''}`
        : `${t('swaptrade_home_txs_sell')}  ${usSharesObj?.symbol ? `${usSharesObj.symbol}.M` : ''}`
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
            const res = await stockMySpotPos({ symbol: '', userId: 1 })
            console.log('[ getStockMyAcctPosres ] >', res.data)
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

    useEffect(() => {
        getIsTrade()
        getQueryUsStocksList()
        if (currentUS.symbol) {
            if (isLoggedIn) {
                setHasSymbol(true)
                getStockMyAcctPos()
                timerAccectRef.current = setInterval(() => {
                    getStockMyAcctPos()
                }, 10000)
            } else {
                setUsSharesObj(currentUS)
            }
        }
        return () => {
            if (timerAccectRef.current) {
                clearTimeout(timerAccectRef.current)
                timerAccectRef.current = null
            }
        }
    }, [currentUS.symbol])
    return (
        <View
            style={[styles.root, splitLayout && styles.rootSplitLayout]}
            className="bg-[--bg-color] text-[--color-text]"
        >
            <KeyboardAwareScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                enableOnAndroid={true}
                extraHeight={scaleUpVertical(100)}
                keyboardShouldPersistTaps="handled"
                enableAutomaticScroll={true}
            >
                <VStack className="w-full border border-[--color-border-line]" style={styles.panel}>
                    <ButtonTabs
                        type="black"
                        options={[
                            t('swaptrade_modal_dialog_option_market'),
                            t('swaptrade_top_tab_limit'),
                        ]}
                        onChange={(index) => {
                            setPriceType(index)
                            setExchangeDistance(
                                index === 0 ? MARKET_EXCHANGE_DISTANCE : LIMIT_EXCHANGE_DISTANCE,
                            )
                            swapInit(index)
                        }}
                    />
                    <VStack className="w-full">
                        <VStack
                            className="bg-[--color-background-primary50]"
                            style={styles.sectionCard}
                        >
                            <HStack className="items-center justify-between w-full">
                                <HStack
                                    className="relative items-center"
                                    style={styles.sectionLabelWrap}
                                >
                                    <Text
                                        className="text-[--color-text-subtle]"
                                        style={styles.sectionLabelText}
                                    >
                                        {t('stonks_from')}
                                    </Text>
                                </HStack>
                                <HStack className="items-center" style={styles.balanceRow}>
                                    <Icon
                                        size={scaleUp(16)}
                                        className=" text-[--color-text-subtle]"
                                        icon="&#xe610;"
                                    />
                                    <Text
                                        className="text-[--color-text-subtle]"
                                        style={styles.sectionLabelText}
                                    >
                                        {formatNumberMany(
                                            isSwapped ? usSharesObj?.balance : coAcctBalance,
                                        ) || 0.0}
                                    </Text>
                                    <Pressable
                                        onPress={() =>
                                            isSwapped ? handleMaxUSAmount() : handleMaxAmount()
                                        }
                                    >
                                        <AlignAndroidText className="text-[--sys-tertiary-tertiary-500]">
                                            {t('commonall_enterfield_btn_max')}
                                        </AlignAndroidText>
                                    </Pressable>
                                </HStack>
                            </HStack>
                            <Animated.View style={topStyle}>
                                <HStack className="items-center justify-between w-full">
                                    <HStack className="items-center" style={styles.assetRow}>
                                        <Image
                                            source={USDT}
                                            style={styles.usdtImage}
                                            contentFit="contain"
                                        />
                                        <Text
                                            className="text-[--color-text] font-semibold"
                                            style={styles.assetCodeText}
                                        >
                                            USDT
                                        </Text>
                                    </HStack>
                                    <Input
                                        className="flex-1 border-0 bg-[transparent]"
                                        style={styles.amountInput}
                                        variant="outline"
                                        size="md"
                                        isDisabled={false}
                                        isInvalid={false}
                                        isReadOnly={false}
                                    >
                                        <InputField
                                            className="text-[--color-text] px-0 font-[600]"
                                            style={styles.amountInputField}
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
                                <View style={styles.targetPriceSection}>
                                    <Text
                                        className="text-[--color-text-subtle]"
                                        style={styles.sectionLabelText}
                                    >
                                        {t('stonks_trading_target_price')}
                                    </Text>
                                    <HStack
                                        className="items-center justify-between"
                                        style={styles.targetPriceRow}
                                    >
                                        <Input
                                            className="border-0 bg-[transparent]"
                                            style={styles.targetPriceInput}
                                            variant="outline"
                                            size="md"
                                            isDisabled={false}
                                            isInvalid={false}
                                            isReadOnly={false}
                                        >
                                            <InputField
                                                className="text-[--color-text] px-0 font-[600]"
                                                style={styles.amountInputField}
                                                placeholderTextColor="#afafaf"
                                                placeholder="0.0"
                                                keyboardType="numeric"
                                                onChangeText={(val) => handlepriceLimitInput(val)}
                                                value={priceLimitInput}
                                            />
                                        </Input>
                                        <Text
                                            className="text-[--color-text] font-[600]"
                                            style={styles.currencyText}
                                        >
                                            USD
                                        </Text>
                                    </HStack>
                                    <Text className="text-[--color-text-subtle]">
                                        ${priceLimitInput || usSharesObj.price || 0.0}
                                    </Text>
                                </View>
                            )}

                            <Pressable
                                style={styles.swapButton}
                                className="bg-[--bg-color] items-center justify-center"
                                onPress={() => {
                                    swapTexts()
                                    setLegalTenderInput('')
                                    setUsSharesInput('')
                                }}
                            >
                                <Icon
                                    size={scaleUp(18)}
                                    className=" text-[--color-text]"
                                    icon="&#xe656;"
                                />
                            </Pressable>
                        </VStack>
                        <VStack
                            className="bg-[--color-background-primary50]"
                            style={styles.sectionCard}
                        >
                            <HStack className="items-center justify-between w-full">
                                <HStack
                                    className="relative items-center"
                                    style={styles.sectionLabelWrap}
                                >
                                    <Text
                                        className="text-[--color-text-subtle]"
                                        style={styles.sectionLabelText}
                                    >
                                        {t('stonks_to')}
                                    </Text>
                                </HStack>
                            </HStack>

                            <Animated.View style={bottomStyle}>
                                <HStack className="items-center justify-between w-full">
                                    <Pressable
                                        className="flex-row items-center"
                                        style={styles.assetPicker}
                                        disabled={isSwapped}
                                        onPress={() => {
                                            searchListModelOpen()
                                        }}
                                    >
                                        <Image
                                            source={myStonks}
                                            style={styles.stockImage}
                                            contentFit="contain"
                                        />
                                        {!hasSymbol ? (
                                            <>
                                                <Text
                                                    className={`${isSwapped ? 'text-[--color-text-subtle-weak]' : 'text-[--color-text]'} font-semibold`}
                                                    style={styles.stockCodeText}
                                                >
                                                    {usSharesObj.symbol + '.M'}
                                                </Text>
                                                <Icon
                                                    size={scaleUp(22)}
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
                                                <View
                                                    className="bg-[--color-background-primary100]"
                                                    style={styles.stockSkeleton}
                                                ></View>
                                            </SkeletonLoading>
                                        )}
                                    </Pressable>
                                    <Input
                                        className="flex-1 border-0 bg-[transparent]"
                                        style={styles.amountInput}
                                        variant="outline"
                                        size="md"
                                        isDisabled={false}
                                        isInvalid={false}
                                        isReadOnly={false}
                                    >
                                        <InputField
                                            className="text-[--color-text] px-0 font-[600]"
                                            style={styles.amountInputField}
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
                        <View className="flex flex-col" style={styles.quoteSummary}>
                            <View className="flex-row items-center justify-between">
                                <Text
                                    className="text-[--color-text-subtle]"
                                    style={styles.quoteText}
                                >
                                    {t('commonall_enterfield_title_to')}
                                </Text>
                                <Text
                                    className="text-[--color-text] font-[500]"
                                    style={styles.quoteText}
                                >
                                    {isSwapped ? legalTenderInput : usSharesInput}{' '}
                                    {isSwapped ? 'USD' : usSharesObj.symbol + '.M'}
                                </Text>
                            </View>
                            <View className="flex-row items-center justify-between">
                                <Text
                                    className="text-[--color-text-subtle]"
                                    style={styles.quoteText}
                                >
                                    {t('swaptrade_order_info_label_price')}
                                </Text>
                                <View
                                    className="flex-row items-center justify-between"
                                    style={styles.rateRow}
                                >
                                    {showRateModal ? (
                                        <Text
                                            className="text-[--color-text] font-[500]"
                                            style={styles.quoteText}
                                        >
                                            {' '}
                                            1 USDT ≈{' '}
                                            {BigNumber(1)
                                                .div(usSharesObj.price)
                                                .toFixed(4)
                                                .replace(/\.?0+$/, '')}{' '}
                                            {usSharesObj.symbol + '.M'}
                                        </Text>
                                    ) : (
                                        <Text
                                            className="text-[--color-text] font-[500]"
                                            style={styles.quoteText}
                                        >
                                            {' '}
                                            1 {usSharesObj.symbol + '.M'} ≈ {usSharesObj.price} USDT
                                        </Text>
                                    )}
                                    <Pressable
                                        className="items-center"
                                        onPress={() => setShowRateModal(!showRateModal)}
                                    >
                                        <Icon
                                            size={scaleUp(18)}
                                            className=" text-[--color-text]"
                                            icon="&#xe605;"
                                        />
                                    </Pressable>
                                </View>
                            </View>

                            <Text className="text-[--color-text-weak]" style={styles.quoteText}>
                                {`${t('stonks_current_market_conditions')}`}
                            </Text>
                        </View>
                    )}

                    {/* 这个是在非美股交易时段的时候给个提示 */}
                    {notUsTradeTime && (
                        <View
                            className="flex-row items-center bg-[--background-color-bg-tip]"
                            style={styles.tradeTimeBanner}
                        >
                            <Icon size={scaleUp(20)} className="text-[#FDBE54]" icon="&#xe601;" />
                            <View className="flex flex-col" style={styles.tradeTimeTextGroup}>
                                <Text className="font-[500] text-[--color-text]">{`${t('stonks_outside_trading_hours')}`}</Text>
                                <View
                                    className="font-[500] flex-row flex-wrap items-center"
                                    style={styles.flexShrink}
                                >
                                    <Text
                                        className="text-[--color-text]"
                                        style={styles.countdownLabel}
                                    >
                                        {t('stonks_market_countdown_open')}:
                                    </Text>
                                    <CountDown times={countdown} />
                                </View>
                                <Text className="text-[--color-text]">{`${t('stonks_next_trading_session')}`}</Text>
                            </View>
                        </View>
                    )}
                    <AppButton
                        type="deal"
                        className="w-full"
                        textClassName=""
                        style={styles.orderButton}
                        textStyle={styles.orderButtonText}
                        onPress={handlePlaceOrder}
                        disabled={!handleSwap}
                        loading={buyLoading}
                    >
                        {orderButtonLabel}
                    </AppButton>
                    <HStack className="items-center" style={styles.termsRow}>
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
                        <Pressable onPress={() => termsOfUsModelOpen()} style={styles.flexShrink}>
                            <AlignAndroidText className="text-[--color-text]">
                                {t('stonks_terms_confirmation')}
                            </AlignAndroidText>
                        </Pressable>
                    </HStack>
                </VStack>
                <View className="w-full" style={styles.bottomSpacer}></View>
            </KeyboardAwareScrollView>
            <Actionsheet
                isOpen={searchListModel}
                snapPoints={[80]}
                onClose={() => searchListModelClose()}
            >
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator
                            className="bg-[--color-text]"
                            style={styles.dragIndicator}
                        />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="items-center justify-between w-full">
                            <Text
                                className="text-[--color-text] font-[500]"
                                style={styles.sheetTitle}
                            >
                                RAW
                            </Text>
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
                        <ActionsheetDragIndicator
                            className="bg-[--color-text]"
                            style={styles.dragIndicator}
                        />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack
                            className="items-center justify-between w-full"
                            style={styles.sheetHeader}
                        >
                            <Text
                                className="text-[--color-text] font-[500]"
                                style={styles.sheetTitle}
                            >
                                {t('stonks_terms_title')}
                            </Text>
                            {/* <Pressable onPress={() => termsOfUsRefClose()}>
                                    <Icon
                                        size={20}
                                        className=" text-[--color-text]"
                                        icon="&#xe63e;"
                                    />
                                </Pressable> */}
                        </HStack>
                        <Separator />
                        <TermsOfUseModal />
                    </View>
                </ActionsheetContent>
            </Actionsheet>
            <Actionsheet isOpen={showActionsheetKYC} snapPoints={[80]} onClose={() => KYCOClose()}>
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator
                            className="bg-[--color-text]"
                            style={styles.dragIndicator}
                        />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="items-center justify-between w-full">
                            {statusKYC == 'home' ? (
                                <Text className="font-[500]" style={styles.sheetTitle}>
                                    {t('stonks_identity_verification')}
                                </Text>
                            ) : (
                                statusKYC !== 'pending' && (
                                    <Pressable onPress={() => setStatusKYC('home')}>
                                        <Icon
                                            size={scaleUp(24)}
                                            className=" text-[--color-text]"
                                            icon="&#xe623;"
                                        />
                                    </Pressable>
                                )
                            )}
                            <Pressable onPress={() => KYCOClose()}>
                                <Icon
                                    size={scaleUp(20)}
                                    className=" text-[--color-text]"
                                    icon="&#xe63e;"
                                />
                            </Pressable>
                        </HStack>
                        <Separator />
                        <IdVerificationModal
                            statusKYC={statusKYC}
                            setType={setStatusKYC}
                            close={() => KYCOClose()}
                        />
                    </View>
                </ActionsheetContent>
            </Actionsheet>
        </View>
    )
})

const styles = StyleSheet.create({
    root: {
        flex: 1,
        marginTop: scaleUpVertical(16),
        paddingHorizontal: scaleUp(16),
    },
    rootSplitLayout: {
        marginTop: scaleUpVertical(8),
        paddingHorizontal: scaleUp(6),
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
    },
    panel: {
        borderRadius: scaleUp(16),
        padding: scaleUp(16),
        paddingBottom: scaleUpVertical(80),
    },
    sectionCard: {
        marginTop: scaleUpVertical(16),
        borderRadius: scaleUp(8),
        paddingHorizontal: scaleUp(16),
        paddingVertical: scaleUpVertical(32),
    },
    sectionLabelWrap: {
        marginBottom: scaleUpVertical(32),
    },
    sectionLabelText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    balanceRow: {
        gap: scaleUp(4),
    },
    assetRow: {
        alignItems: 'center',
    },
    usdtImage: {
        marginLeft: scaleUp(5),
        marginRight: scaleUp(6),
        width: scaleUp(32),
        height: scaleUp(32),
        borderRadius: scaleUp(20),
    },
    stockImage: {
        marginLeft: scaleUp(5),
        marginRight: scaleUp(3),
        width: scaleUp(32),
        height: scaleUp(32),
        borderRadius: scaleUp(20),
    },
    assetCodeText: {
        fontSize: scaleUpFont(20),
        lineHeight: scaleUpFont(28),
    },
    stockCodeText: {
        fontSize: scaleUpFont(18),
        lineHeight: scaleUpFont(24),
    },
    amountInput: {
        minHeight: scaleUpVertical(64),
    },
    amountInputField: {
        fontSize: scaleUpFont(24),
        lineHeight: scaleUpFont(32),
    },
    targetPriceSection: {
        marginTop: scaleUpVertical(14),
    },
    targetPriceRow: {
        marginTop: scaleUpVertical(10),
    },
    targetPriceInput: {
        width: scaleUp(220),
        minHeight: scaleUpVertical(64),
    },
    currencyText: {
        fontSize: scaleUpFont(18),
        lineHeight: scaleUpFont(24),
    },
    swapButton: {
        position: 'absolute',
        left: '50%',
        bottom: -scaleUpVertical(34),
        zIndex: 2,
        width: scaleUp(36),
        height: scaleUp(36),
        borderRadius: scaleUp(999),
        transform: [{ translateY: -scaleUpVertical(9) }],
    },
    assetPicker: {
        gap: scaleUp(4),
    },
    stockSkeleton: {
        width: scaleUp(112),
        height: scaleUpVertical(20),
        borderRadius: scaleUp(4),
    },
    quoteSummary: {
        gap: scaleUpVertical(16),
        paddingVertical: scaleUpVertical(16),
    },
    quoteText: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(18),
    },
    rateRow: {
        gap: scaleUp(4),
    },
    tradeTimeBanner: {
        gap: scaleUp(8),
        marginTop: scaleUpVertical(16),
        borderRadius: scaleUp(8),
        paddingHorizontal: scaleUp(12),
        paddingVertical: scaleUpVertical(8),
    },
    tradeTimeTextGroup: {
        flexShrink: 1,
        gap: scaleUpVertical(4),
    },
    countdownLabel: {
        marginRight: scaleUp(8),
    },
    orderButton: {
        width: '100%',
        height: scaleUpVertical(44),
        marginVertical: scaleUpVertical(32),
        paddingHorizontal: scaleUp(16),
        borderRadius: scaleUp(8),
    },
    orderButtonText: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(24),
    },
    termsRow: {
        gap: scaleUp(8),
    },
    bottomSpacer: {
        height: scaleUpVertical(80),
    },
    dragIndicator: {
        width: scaleUp(40),
        marginBottom: scaleUpVertical(16),
    },
    sheetHeader: {
        paddingHorizontal: scaleUp(16),
    },
    sheetTitle: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(22),
    },
    flexShrink: {
        flexShrink: 1,
    },
})

export default Transaction
