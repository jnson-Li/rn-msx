import { View, Text, Pressable, Platform, StyleSheet } from 'react-native'
import { useState, useRef, useEffect, useContext, useCallback, memo, useMemo } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import Icon from '@/components/Icon'
import { useTranslation } from 'react-i18next'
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
import { Checkbox, CheckboxIndicator, CheckboxIcon } from '@/components/ui/checkbox'
import { CheckIcon } from '@/components/ui/icon'
import { AlertContext } from '@/layout/AlertContext'
import SearchStonksList from '@/views/home/components/SearchStonksList'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import {
    stockTrade,
    stockMySpotPos,
    queryKycStatus,
    isTrade,
    coAcctUsdBalance,
} from '@/api/us-trade.js'
import Separator from '@/components/Separator'
import { setMyAcctPosList } from '@/store/slices/dealslices'
import { setStonksTermsConfirmation } from '@/store/slices/auth-slice.js'
import { useSelector, useDispatch } from 'react-redux'
import BigNumber from 'bignumber.js'
import IdVerificationModal from '@/views/stonks100-details-v2/components/IdVerificationModal'
import TermsOfUseModal from '@/views/stonks100-details/components/TermsOfUseModal'
import CountDown from '@/views/stonks100-details/components/CountDown'
import { useLocalAuth } from '@/hooks/useLocalAuth'
import { useToast } from '@/hooks/useToast.jsx'
import { emitter } from '@/utils/bus.js'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { formatNumberMany } from '@/utils/utils.js'
import StageSliderReanimated from '@/components/StageSliderReanimated'
import { jsTheme } from '@/theme/jstheme'
import { useSumsubKyc } from '@/hooks/useSumsubKyc'

import AppButton from '@/components/AppButton'
import DepositIcon from '@/assets/icon/trade/DepositIcon'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)
// 默认先回退老 KYC 流程；需要切到 Sumsub 时改为 true。
const ENABLE_SUMSUB_KYC = false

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
    const { isLoggedIn, theme } = useSelector((state) => state.user)
    const toast = useToast()
    const { requireLogin } = useRequireLogin()
    const [legalTenderInput, setLegalTenderInput] = useState('') // 法币输入框
    const [statusKYC, setStatusKYC] = useState('')
    const [showActionsheetKYC, setShowActionsheetKYC] = useState(false)
    const [termsOfUsModel, setTermsOfUsModel] = useState(false)
    const [searchListModel, setSearchListModel] = useState(false)
    const [showOrderTypeSheet, setShowOrderTypeSheet] = useState(false)
    const [showCurrencySheet, setShowCurrencySheet] = useState(false)
    const [marketInputMode, setMarketInputMode] = useState('amount') // 'amount' | 'quantity'
    const [sliderPct, setSliderPct] = useState(0)
    const [notUsTradeTime, setNotUsTradeTime] = useState(false) // 是否在交易时间内
    const [usSharesObj, setUsSharesObj] = useState({ symbol: '' }) // 美股提供默认值
    const [priceLimitInput, setPriceLimitInput] = useState('') // 价格限制输入框
    const [usSharesInput, setUsSharesInput] = useState('') // 美股输入框
    const [countdown, setCountdown] = useState() // 添加倒计时状态
    const [buyLoading, setBuyLoading] = useState(false) // 是否在交易时间内
    const [hasSymbol, setHasSymbol] = useState(false)
    const [coAcctBalance, setCoAcctBalance] = useState('0') // 买入余额(USD)
    const { ensureKycPassed } = useSumsubKyc({ levelName: 'id-only' })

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

    const handleDeposit = useCallback(() => {
        requireLogin(
            () => {
                navigation.navigate('rechargeScreen', { name: 'USDT', netWork: 'SOL' })
            },
            { stack: 'Stonks100DetailsV2' },
        )
    }, [navigation, requireLogin])

    const applyAmountPercent = useCallback(
        (pct) => {
            // StageSlider onPercentChange 会在重渲染时回调当前百分比，避免重复覆盖手输值
            if (Math.round(pct) === Math.round(sliderPct)) return
            setSliderPct(pct)
            const ratio = BigNumber(pct).div(100)
            const pxNum =
                priceType === 1
                    ? Number(priceLimitInput || usSharesObj?.price || 0)
                    : Number(usSharesObj?.price || 0)
            if (!pxNum || pxNum <= 0) return

            if (!isSwapped) {
                const max = BigNumber(coAcctBalance || 0)
                if (max.lte(0)) {
                    setLegalTenderInput('')
                    setUsSharesInput('')
                    return
                }
                const amtStr = max
                    .times(ratio)
                    .decimalPlaces(8, BigNumber.ROUND_DOWN)
                    .toFixed(8)
                    .replace(/\.?0+$/, '')
                setLegalTenderInput(amtStr || '')
                const shares = BigNumber(amtStr || 0)
                    .div(pxNum)
                    .decimalPlaces(8, BigNumber.ROUND_DOWN)
                    .toFixed(8)
                    .replace(/\.?0+$/, '')
                setUsSharesInput(shares || '')
            } else {
                const max = BigNumber(usSharesObj.useBalance ?? usSharesObj.balance ?? 0)
                if (max.lte(0)) {
                    setUsSharesInput('')
                    setLegalTenderInput('')
                    return
                }
                const volStr = max
                    .times(ratio)
                    .decimalPlaces(8, BigNumber.ROUND_DOWN)
                    .toFixed(8)
                    .replace(/\.?0+$/, '')
                setUsSharesInput(volStr || '')
                const usdStr = BigNumber(volStr || 0)
                    .times(pxNum)
                    .decimalPlaces(8, BigNumber.ROUND_DOWN)
                    .toFixed(8)
                    .replace(/\.?0+$/, '')
                setLegalTenderInput(usdStr || '')
            }
        },
        [isSwapped, coAcctBalance, usSharesObj, priceType, priceLimitInput, sliderPct],
    )
    const handleSliderStageChange = useCallback((idx) => applyAmountPercent(idx * 25), [applyAmountPercent])
    const handleSliderPercentChange = useCallback((pct) => applyAmountPercent(pct), [applyAmountPercent])

    const effectivePriceNum = useMemo(() => {
        const p =
            priceType === 1
                ? Number(priceLimitInput || usSharesObj?.price || 0)
                : Number(usSharesObj?.price || 0)
        return Number.isFinite(p) ? p : 0
    }, [priceType, priceLimitInput, usSharesObj?.price])

    const buyableQtyText = useMemo(() => {
        if (isSwapped || !legalTenderInput || effectivePriceNum <= 0) return '--'
        const q = BigNumber(legalTenderInput)
            .div(effectivePriceNum)
            .decimalPlaces(6, BigNumber.ROUND_DOWN)
            .toFixed(6)
            .replace(/\.?0+$/, '')
        if (!q) return '--'
        return usSharesObj?.symbol ? `${q} ${usSharesObj.symbol}.M` : q
    }, [isSwapped, legalTenderInput, effectivePriceNum, usSharesObj?.symbol])

    const sellQuoteText = useMemo(() => {
        if (!isSwapped || !usSharesInput || effectivePriceNum <= 0) return '--'
        return (
            BigNumber(usSharesInput)
                .times(effectivePriceNum)
                .decimalPlaces(4, BigNumber.ROUND_DOWN)
                .toFixed(4)
                .replace(/\.?0+$/, '') + ' USDT'
        )
    }, [isSwapped, usSharesInput, effectivePriceNum])

    const handlePlaceOrder = () => {
        requireLogin(
            async () => {
                setBuyLoading(true)
                if (!stonksTermsConfirmation) {
                    showAlert(t('terms_and_conditions_notice'), { type: 'warning' })
                    setBuyLoading(false)
                    return
                }
                // if (biometricIdentification) authentication()
                try {
                    if (ENABLE_SUMSUB_KYC) {
                        const kycPassed = await ensureKycPassed()
                        if (!kycPassed) {
                            setBuyLoading(false)
                            return
                        }
                    } else {
                        const resKYC = await queryKycStatus()
                        if (resKYC?.extra?.code === 0 && [1, 2, 3].includes(resKYC.data)) {
                            switch (resKYC.data) {
                                case 1:
                                    setBuyLoading(false)
                                    setStatusKYC('pending')
                                    KYCOpen()
                                    return
                                case 3:
                                    setBuyLoading(false)
                                    setStatusKYC('unpass')
                                    KYCOpen()
                                    return
                                default:
                                    break
                            }
                        } else {
                            setBuyLoading(false)
                            setStatusKYC('home')
                            KYCOpen()
                            return
                        }
                    }

                    if (isSwapped) {
                        if (!usSharesInput || Number(usSharesInput) <= 0) {
                            setBuyLoading(false)
                            toast.show({
                                message: t('stonks_trade_input_us_stock_quantity'),
                                type: 'error',
                            })
                            return
                        }
                    } else if (!legalTenderInput || Number(legalTenderInput) <= 0) {
                        setBuyLoading(false)
                        toast.show({
                            message: t('stonks_please_enter_amount_send'),
                            type: 'error',
                        })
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

                        setLegalTenderInput('')
                        setUsSharesInput('')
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
            { stack: 'Stonks100DetailsV2' },
        )
    }

    // 沿用原有逻辑：isTrade=false 且有开盘时间=休市；无开盘时间=已下架
    const isMarketClosed = notUsTradeTime && !!countdown && priceType === 0
    const isDelisted = notUsTradeTime && !countdown && priceType === 0
    const isOrderDisabled = !handleSwap || buyLoading
    const isStatusDisabled = isMarketClosed || isDelisted

    const orderButtonLabel = isStatusDisabled
        ? isDelisted
            ? t('stonks_delisted_short')
            : t('stonks_market_closed_short')
        : !isSwapped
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
        const openSearch = () => searchListModelOpen()
        emitter.on('OPEN_RWA_SEARCH', openSearch)
        return () => {
            emitter.off('OPEN_RWA_SEARCH', openSearch)
        }
    }, [searchListModelOpen])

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

    const symbolLabel = usSharesObj?.symbol ? `${usSharesObj.symbol}.M` : ''

    const calculatedAmount = useMemo(() => {
        if (!usSharesInput || effectivePriceNum <= 0) return ''
        return BigNumber(usSharesInput)
            .times(effectivePriceNum)
            .decimalPlaces(4, BigNumber.ROUND_DOWN)
            .toFixed(4)
            .replace(/\.?0+$/, '')
    }, [usSharesInput, effectivePriceNum])

    return (
        <View style={styles.root} className="bg-[--bg-color] text-[--color-text]">
            <VStack className="w-full" style={styles.panelNew}>
                {/* 买入/卖出 */}
                <View style={styles.buySellRow}>
                    <Pressable
                        onPress={() => { setIsSwapped(false); setLegalTenderInput(''); setUsSharesInput(''); setSliderPct(0) }}
                        className={!isSwapped ? 'bg-[--background-color-bg-up-t30]' : 'bg-[--color-background-primary50]'}
                        style={styles.buySellSide}
                    >
                        <Text
                            className={!isSwapped ? 'text-[--color-text]' : 'text-[--color-text-subtle]'}
                            style={styles.buySellSideText}
                        >
                            {t('swaptrade_home_txs_buy')}
                        </Text>
                    </Pressable>
                    <Pressable
                        onPress={() => { setIsSwapped(true); setLegalTenderInput(''); setUsSharesInput(''); setSliderPct(0) }}
                        className={isSwapped ? 'bg-[--background-color-bg-down-t30]' : 'bg-[--color-background-primary50]'}
                        style={styles.buySellSide}
                    >
                        <Text
                            className={isSwapped ? 'text-[--color-text]' : 'text-[--color-text-subtle]'}
                            style={styles.buySellSideText}
                        >
                            {t('swaptrade_home_txs_sell')}
                        </Text>
                    </Pressable>
                </View>

                {/* 委托类型 */}
                <Pressable
                    onPress={() => setShowOrderTypeSheet(true)}
                    style={styles.fieldCard}
                    className="bg-[--color-background-primary50]"
                >
                    <Text className="text-[--color-text]" style={styles.fieldCardMainText}>
                        {priceType === 0 ? t('stonks_market_order') : t('stonks_limit_order')}
                    </Text>
                    <Icon size={scaleUp(18)} className="text-[--color-text-subtle]" icon="&#xe62a;" />
                </Pressable>

                {priceType === 0 ? (
                    <>
                        {/* 市价 - 占位 */}
                        <View style={styles.fieldCard} className="bg-[--color-background-primary50]">
                            <Text className="text-[--color-text-subtle]" style={styles.marketPricePlaceholder}>
                                {t('swaptrade_modal_dialog_option_market')}
                            </Text>
                        </View>
                        {/* 成交金额/数量 - 浮动标签输入 */}
                        <View style={styles.floatingFieldCard} className="bg-[--color-background-primary50]">
                            <View style={styles.floatingFieldLeft}>
                                <Text className="text-[--color-text-subtle]" style={styles.floatingLabel}>
                                    {marketInputMode === 'amount' ? t('rwa_currency_unit_amt') : t('rwa_currency_unit_qty')}
                                </Text>
                                <Input className="border-0 bg-[transparent]" style={styles.floatingInput} variant="outline" size="md">
                                    <InputField
                                        className="text-[--color-text] px-0 font-[600]"
                                        style={styles.floatingInputField}
                                        placeholderTextColor="#afafaf"
                                        placeholder="0.0"
                                        keyboardType="numeric"
                                        value={marketInputMode === 'amount' ? legalTenderInput : usSharesInput}
                                        onChangeText={(text) => {
                                            if (marketInputMode === 'amount') {
                                                handleLegalTenderInput(text)
                                            } else {
                                                handleUsSharesInput(text)
                                            }
                                        }}
                                    />
                                </Input>
                            </View>
                            <Pressable onPress={() => setShowCurrencySheet(true)} style={styles.currencySelector}>
                                <Text className="text-[--color-text] font-[600]" style={styles.currencySelectorText}>
                                    {marketInputMode === 'amount' ? 'USDT' : symbolLabel}
                                </Text>
                                <Icon size={scaleUp(14)} className="text-[--color-text-subtle]" icon="&#xe62a;" />
                            </Pressable>
                        </View>
                    </>
                ) : (
                    <>
                        {/* 限价 - 价格(USDT) */}
                        <View style={styles.floatingFieldCard} className="bg-[--color-background-primary50]">
                            <View style={styles.floatingFieldLeft}>
                                <Text className="text-[--color-text-subtle]" style={styles.floatingLabel}>
                                    {t('rwa_price_label')} (USDT)
                                </Text>
                                <Input className="border-0 bg-[transparent]" style={styles.floatingInput} variant="outline" size="md">
                                    <InputField
                                        className="text-[--color-text] px-0 font-[600]"
                                        style={styles.floatingInputField}
                                        placeholderTextColor="#afafaf"
                                        placeholder="0.0"
                                        keyboardType="numeric"
                                        value={priceLimitInput}
                                        onChangeText={(val) => handlepriceLimitInput(val)}
                                    />
                                </Input>
                            </View>
                        </View>
                        {/* 限价 - 数量 */}
                        <View style={styles.floatingFieldCard} className="bg-[--color-background-primary50]">
                            <View style={styles.floatingFieldLeft}>
                                <Text className="text-[--color-text-subtle]" style={styles.floatingLabel}>
                                    {t('rwa_currency_unit_qty')}
                                </Text>
                                <Input className="border-0 bg-[transparent]" style={styles.floatingInput} variant="outline" size="md">
                                    <InputField
                                        className="text-[--color-text] px-0 font-[600]"
                                        style={styles.floatingInputField}
                                        placeholderTextColor="#afafaf"
                                        placeholder="0.0"
                                        keyboardType="numeric"
                                        value={usSharesInput}
                                        onChangeText={(text) => handleUsSharesInput(text)}
                                    />
                                </Input>
                            </View>
                            <Text className="text-[--color-text] font-[500]" style={styles.currencySelectorText}>
                                {symbolLabel}
                            </Text>
                        </View>
                    </>
                )}

                {/* 步进器 - 联动可用余额 */}
                <StageSliderReanimated
                    stages={5}
                    initialStage={0}
                    activeColor={jsTheme[theme].colorText}
                    inactiveColor={jsTheme[theme].colorBackgroundPrimary100}
                    circleRadius={4}
                    dotSize={12}
                    lineThickness={2}
                    onStageChange={handleSliderStageChange}
                    onPercentChange={handleSliderPercentChange}
                    style={{ height: 36, paddingTop: 8, marginBottom: scaleUpVertical(12) }}
                />

                {/* 限价模式下的成交金额 */}
                {priceType === 1 && (
                    <View style={styles.floatingFieldCard} className="bg-[--color-background-primary50]">
                        <View style={styles.floatingFieldLeft}>
                            <Text className="text-[--color-text-subtle]" style={styles.floatingLabel}>
                                {t('rwa_currency_unit_amt')}
                            </Text>
                            <Input className="border-0 bg-[transparent]" style={styles.floatingInput} variant="outline" size="md">
                                <InputField
                                    className="text-[--color-text] px-0 font-[600]"
                                    style={styles.floatingInputField}
                                    placeholderTextColor="#afafaf"
                                    placeholder="0.0"
                                    keyboardType="numeric"
                                    value={legalTenderInput}
                                    onChangeText={(text) => handleLegalTenderInput(text)}
                                />
                            </Input>
                        </View>
                        <Text className="text-[--color-text] font-[500]" style={styles.currencySelectorText}>
                            USDT
                        </Text>
                    </View>
                )}

                {/* 可用 */}
                <HStack className="justify-between items-center w-full" style={styles.infoLine}>
                    <Text className="text-[--color-text-subtle]" style={styles.metaLabel}>
                        {t('account_asset_available')}
                    </Text>
                    <HStack className="items-center" style={styles.availableRight}>
                        <Text className="text-[--color-text]" style={styles.infoValue}>
                            {formatNumberMany(
                                isSwapped ? usSharesObj?.useBalance ?? usSharesObj?.balance : coAcctBalance,
                            ) || '0'}
                            {isSwapped && usSharesObj.symbol ? ` ${usSharesObj.symbol}.M` : ' USDT'}
                        </Text>
                        <Pressable
                            hitSlop={8}
                            onPress={handleDeposit}
                            style={styles.plusBtn}
                            className="justify-center items-center"
                        >
                            <DepositIcon size={scaleUp(16)} />
                        </Pressable>
                    </HStack>
                </HStack>

                {/* 可买/可卖 */}
                <HStack className="justify-between items-center w-full" style={styles.infoLine}>
                    <Text className="text-[--color-text-subtle]" style={styles.metaLabel}>
                        {isSwapped ? t('xcard_sellable') : t('xcard_buyable')}
                    </Text>
                    <Text className="text-[--color-text]" style={styles.infoValue}>
                        {isSwapped ? sellQuoteText : buyableQtyText}
                    </Text>
                </HStack>

                {/* 非交易时段提示 */}
                {isMarketClosed && !isDelisted && (
                    <View className="flex-row items-center bg-[--color-text-subtle-weak]" style={styles.tradeTimeBanner}>
                        <Icon size={scaleUp(20)} className="text-[#FDBE54]" icon="&#xe601;" />
                        <View className="flex flex-col" style={styles.tradeTimeTextGroup}>
                            <Text className="font-[500] text-[--color-text]">{t('stonks_outside_trading_hours')}</Text>
                            <View className="font-[500] flex-row flex-wrap items-center" style={styles.flexShrink}>
                                <Text className="text-[--color-text]" style={styles.countdownLabel}>
                                    {t('stonks_market_countdown_open')}:
                                </Text>
                                <CountDown times={countdown} />
                            </View>
                            <Text className="text-[--color-text]">{t('stonks_next_trading_session')}</Text>
                        </View>
                    </View>
                )}

                {/* 下单按钮 */}
                <AppButton
                    className={
                        isStatusDisabled
                            ? 'bg-[--color-text-subtle-weak]'
                            : isSwapped
                              ? 'bg-[--color-text-down]'
                              : 'bg-[--color-text-up]'
                    }
                    style={[
                        styles.orderButton,
                        isOrderDisabled && !isStatusDisabled && styles.orderButtonDisabled,
                    ]}
                    onPress={handlePlaceOrder}
                    disabled={isOrderDisabled}
                >
                    <Text style={[styles.orderButtonText, isSwapped && styles.orderButtonTextSell]}>
                        {orderButtonLabel}
                    </Text>
                </AppButton>
                <HStack className="items-center" style={styles.termsRow}>
                    <Checkbox
                        size="md"
                        isInvalid={false}
                        isDisabled={false}
                        isChecked={stonksTermsConfirmation}
                        onChange={(val) => {
                            dispatch(setStonksTermsConfirmation(val))
                        }}
                    >
                        <CheckboxIndicator className="bg-[#fff]">
                            <CheckboxIcon as={CheckIcon} />
                        </CheckboxIndicator>
                    </Checkbox>
                    <Pressable onPress={termsOfUsModelOpen} style={styles.flexShrink}>
                        <Text className="text-[--color-text]">{t('stonks_terms_confirmation')}</Text>
                    </Pressable>
                </HStack>
            </VStack>

            {/* 订单类型 Actionsheet */}
            <Actionsheet isOpen={showOrderTypeSheet} snapPoints={[40]} onClose={() => setShowOrderTypeSheet(false)}>
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator className="bg-[--color-text]" style={styles.dragIndicator} />
                    </ActionsheetDragIndicatorWrapper>
                    <Text className="text-[--color-text] font-[600]" style={styles.sheetCenterTitle}>
                        {t('rwa_order_type_title')}
                    </Text>
                    <Pressable
                        onPress={() => { setPriceType(1); setShowOrderTypeSheet(false) }}
                        style={styles.sheetOptionRow}
                    >
                        <View style={styles.sheetOptionLeft}>
                            <Text className="text-[--color-text] font-[500]" style={styles.sheetOptionTitle}>
                                {t('stonks_limit_order')}
                            </Text>
                            <Text className="text-[--color-text-subtle]" style={styles.sheetOptionDesc}>
                                {t('rwa_limit_order_desc')}
                            </Text>
                        </View>
                        {priceType === 1 && (
                            <ChooseIcon
                                size={scaleUp(16)}
                            />
                        )}
                    </Pressable>
                    <Pressable
                        onPress={() => { setPriceType(0); setShowOrderTypeSheet(false) }}
                        style={styles.sheetOptionRow}
                    >
                        <View style={styles.sheetOptionLeft}>
                            <Text className="text-[--color-text] font-[500]" style={styles.sheetOptionTitle}>
                                {t('stonks_market_order')}
                            </Text>
                            <Text className="text-[--color-text-subtle]" style={styles.sheetOptionDesc}>
                                {t('rwa_market_order_desc')}
                            </Text>
                        </View>
                        {priceType === 0 && (
                            <ChooseIcon size={scaleUp(16)} />
                        )}
                    </Pressable>
                </ActionsheetContent>
            </Actionsheet>

            {/* 货币单位 Actionsheet */}
            <Actionsheet isOpen={showCurrencySheet} snapPoints={[30]} onClose={() => setShowCurrencySheet(false)}>
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator className="bg-[--color-text]" style={styles.dragIndicator} />
                    </ActionsheetDragIndicatorWrapper>
                    <Text className="text-[--color-text] font-[600]" style={styles.sheetCenterTitle}>
                        {t('rwa_currency_unit_title')}
                    </Text>
                    <Pressable
                        onPress={() => { setMarketInputMode('quantity'); setShowCurrencySheet(false); setLegalTenderInput(''); setUsSharesInput(''); setSliderPct(0) }}
                        style={styles.sheetOptionRow}
                    >
                        <Text className="text-[--color-text]" style={styles.sheetOptionTitle}>
                            {t('rwa_currency_unit_qty')} ({symbolLabel})
                        </Text>
                        {marketInputMode === 'quantity' && (
                            <ChooseIcon size={scaleUp(16)} />
                        )}
                    </Pressable>
                    <Pressable
                        onPress={() => { setMarketInputMode('amount'); setShowCurrencySheet(false); setLegalTenderInput(''); setUsSharesInput(''); setSliderPct(0) }}
                        style={styles.sheetOptionRow}
                    >
                        <Text className="text-[--color-text]" style={styles.sheetOptionTitle}>
                            {t('rwa_currency_unit_amt')} (USDT)
                        </Text>
                        {marketInputMode === 'amount' && (
                            <ChooseIcon size={scaleUp(16)} />
                        )}
                    </Pressable>
                </ActionsheetContent>
            </Actionsheet>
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
                        <HStack className="justify-between items-center w-full">
                            <Text
                                className="text-[--color-text] font-[500]"
                                style={styles.sheetTitle}
                            >
                                RAW
                            </Text>
                        </HStack>

                        <Separator />

                        <SearchStonksList
                            navigation={navigation}
                            close={searchListModelClose}
                            detailsRouteName="Stonks100DetailsV2"
                        />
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
                            className="justify-between items-center w-full"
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
            {!ENABLE_SUMSUB_KYC && (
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
                            <HStack className="justify-between items-center w-full">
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
            )}
        </View>
    )
})

const styles = StyleSheet.create({
    root: {
        paddingHorizontal: scaleUp(16),
        paddingTop: scaleUpVertical(8),
    },
    panelNew: {
        paddingBottom: scaleUpVertical(8),
    },
    buySellRow: {
        flexDirection: 'row',
        borderRadius: scaleUp(8),
        padding: scaleUp(3),
        marginBottom: scaleUpVertical(12),
    },
    buySellSide: {
        flex: 1,
        paddingVertical: scaleUpVertical(10),
        borderRadius: scaleUp(6),
        alignItems: 'center',
        justifyContent: 'center',
    },
    buySellSideText: {
        fontSize: scaleUpFont(15),
        fontWeight: '600',
    },
    fieldCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: scaleUpVertical(44),
        borderRadius: scaleUp(8),
        paddingHorizontal: scaleUp(14),
        paddingVertical: scaleUpVertical(10),
        marginBottom: scaleUpVertical(8),
    },
    fieldCardMainText: {
        fontSize: scaleUpFont(15),
        fontWeight: '500',
    },
    marketPricePlaceholder: {
        fontSize: scaleUpFont(14),
    },
    floatingFieldCard: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: scaleUpVertical(56),
        borderRadius: scaleUp(8),
        paddingHorizontal: scaleUp(14),
        paddingVertical: scaleUpVertical(8),
        marginBottom: scaleUpVertical(8),
    },
    floatingFieldLeft: {
        flex: 1,
    },
    floatingLabel: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
        marginBottom: scaleUpVertical(2),
    },
    floatingInput: {
        minHeight: scaleUpVertical(28),
    },
    floatingInputField: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(22),
    },
    currencySelector: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleUp(4),
        paddingLeft: scaleUp(10),
    },
    currencySelectorText: {
        fontSize: scaleUpFont(14),
    },
    metaLabel: {
        fontSize: scaleUpFont(13),
        lineHeight: scaleUpFont(18),
    },
    infoLine: {
        marginBottom: scaleUpVertical(6),
    },
    availableRight: {
        gap: scaleUp(8),
        alignItems: 'center',
    },
    infoValue: {
        fontSize: scaleUpFont(13),
        fontWeight: '400',
    },
    plusBtn: {
        width: scaleUp(16),
        height: scaleUp(16),
        borderRadius: scaleUp(11),
    },
    plusBtnText: {
        color: '#0a0a0a',
        fontSize: scaleUpFont(16),
        fontWeight: '700',
        lineHeight: scaleUpFont(18),
    },
    tradeTimeBanner: {
        gap: scaleUp(8),
        marginTop: scaleUpVertical(12),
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
        height: scaleUpVertical(48),
        marginTop: scaleUpVertical(14),
        marginBottom: scaleUpVertical(4),
        borderRadius: scaleUp(999),
        alignItems: 'center',
        justifyContent: 'center',
    },
    orderButtonDisabled: {
        opacity: 0.5,
    },
    orderButtonText: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(24),
        fontWeight: '500',
        color: '#000',
    },
    orderButtonTextSell: {
        color: '#fff',
    },
    termsRow: {
        marginTop: scaleUpVertical(8),
        gap: scaleUp(8),
    },
    dragIndicator: {
        width: scaleUp(40),
        marginBottom: scaleUpVertical(12),
    },
    sheetCenterTitle: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(22),
        textAlign: 'center',
        marginBottom: scaleUpVertical(16),
    },
    sheetOptionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        paddingHorizontal: scaleUp(16),
        paddingVertical: scaleUpVertical(14),
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.06)',
    },
    sheetOptionLeft: {
        flex: 1,
    },
    sheetOptionTitle: {
        fontSize: scaleUpFont(15),
        lineHeight: scaleUpFont(22),
    },
    sheetOptionDesc: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(18),
        marginTop: scaleUpVertical(2),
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
