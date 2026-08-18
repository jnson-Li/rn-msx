import { View, Pressable, Platform, StyleSheet, Keyboard } from 'react-native'
import { useState, useRef, useEffect, useContext, useCallback, memo, useMemo } from 'react'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import Icon from '@/components/Icon'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/core'
import { useIsFocused } from '@react-navigation/native'
import {
    Actionsheet,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
    ActionsheetBackdrop,
} from '@/components/ui/actionsheet'
import BottomCard from '@/components/BottomCard'
import { Checkbox, CheckboxIndicator, CheckboxIcon } from '@/components/ui/checkbox'
import { CheckIcon } from '@/components/ui/icon'
import { AlertContext } from '@/layout/AlertContext'
import SearchStonksList from '@/views/home/components/SearchStonksList'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { stockTrade, stockMySpotPos, coAcctUsdBalance } from '@/api/us-trade.js'
import { CRYPTO_SPOT_STOCK_TYPE } from '@/features/trade/shared/constants/tradeModes'
import { getUserType } from '@/api/auth.js'
import { xcardRechargeRate } from '@/api/xcard.js'
import Separator from '@/components/Separator'
import { setMyAcctPosList } from '@/store/slices/dealslices'
import { setStonksTermsConfirmation } from '@/store/slices/auth-slice.js'
import { useSelector, useDispatch } from 'react-redux'
import BigNumber from 'bignumber.js'
import TermsOfUseModal from '@/views/stonks100-details/components/TermsOfUseModal'
import CountDown from '@/views/stonks100-details-v2/components/CountDown'
import { useLocalAuth } from '@/hooks/useLocalAuth'
import { useToast } from '@/hooks/useToast.jsx'
import { emitter } from '@/utils/bus.js'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import {
    formatDecimalInput,
    formatNumberMany,
    formatNumberWithCommasFixed2,
    getDecimalInputMaxLength,
} from '@/utils/utils.js'
import StageSliderReanimated from '@/components/StageSliderReanimated'
import { jsTheme } from '@/theme/jstheme'
import { useSumsubKyc } from '@/hooks/useSumsubKyc'

import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import DepositIcon from '@/assets/icon/trade/DepositIcon'
import FloatingTextInput from '@/components/FloatingTextInput'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'
import CardBindingPop from '@/views/accont/components/CardBindingPop'
import MsxSpotOrderBook from './MsxSpotOrderBook'
import { useSpotTicker } from '@/views/spot-details/hooks/useSpotTicker'
import { useMergedSpotOrderBook } from '@/views/spot-details/hooks/useMergedSpotOrderBook'

import FeeDeduction from '@/components/FeeDeductionSheet'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)
const ENABLE_NEW_KYC_CHECK = true

/** 个股详情：status === 2 表示已下架 */
const delistedFromStockDetail = (us) => Number(us?.status) === 2

const formatOrderSize = (value, precision = 8, roundingMode = BigNumber.ROUND_DOWN) => {
    const places = Math.max(0, Number(precision) || 0)
    return BigNumber(value)
        .decimalPlaces(places, roundingMode)
        .toFixed(places)
        .replace(/\.?0+$/, '')
}

const Transaction = memo(({ currentUS }) => {
    const navigation = useNavigation()
    const isScreenFocused = useIsFocused()
    const dispatch = useDispatch()
    const { showAlert } = useContext(AlertContext)
    const { t, i18n } = useTranslation()
    const spotTicker = useSpotTicker(currentUS?.symbol)
    const {
        steps: orderBookSteps,
        selectedStep: orderBookSelectedStep,
        setSelectedStep: setOrderBookSelectedStep,
        asks: orderBookAsks,
        bids: orderBookBids,
        latestPrice: orderBookLatestPrice,
        serverAggregated: orderBookServerAggregated,
    } = useMergedSpotOrderBook(currentUS?.symbol)
    const [legalTenderObj, setLegalTenderObj] = useState({}) // 法币对象
    const [priceType, setPriceType] = useState(0)
    const [isSwapped, setIsSwapped] = useState(false)
    const { stonksTermsConfirmation } = useSelector((state) => state.auth)
    const { authentication, hasHardwareSupportVal, isEnrolledVal } = useLocalAuth()
    const { isLoggedIn, theme, userInfo } = useSelector((state) => state.user)
    const toast = useToast()
    const { requireLogin } = useRequireLogin()
    const [legalTenderInput, setLegalTenderInput] = useState('') // 法币输入框
    const [termsOfUsModel, setTermsOfUsModel] = useState(false)
    const [searchListModel, setSearchListModel] = useState(false)
    const [showOrderTypeSheet, setShowOrderTypeSheet] = useState(false)
    const [showCurrencySheet, setShowCurrencySheet] = useState(false)
    const [marketInputMode, setMarketInputMode] = useState('amount') // 'amount' | 'quantity'
    const [notUsTradeTime, setNotUsTradeTime] = useState(false) // 是否在交易时间内
    const [usSharesObj, setUsSharesObj] = useState({ symbol: '' }) // 美股提供默认值
    const [priceLimitInput, setPriceLimitInput] = useState('') // 价格限制输入框
    const [usSharesInput, setUsSharesInput] = useState('') // 美股输入框
    const [countdown, setCountdown] = useState() // 添加倒计时状态
    const [buyLoading, setBuyLoading] = useState(false) // 是否在交易时间内
    const [hasSymbol, setHasSymbol] = useState(false)
    const [coAcctBalance, setCoAcctBalance] = useState('0') // 买入余额(USD)
    const { ensureKycPassed } = useSumsubKyc({ levelName: 'id-only' })
    const lastSliderPctRef = useRef(-1)
    const [leftPanelHeight, setLeftPanelHeight] = useState(0)

    const coAcctBalanceTimerRef = useRef(null)

    const timerAccectRef = useRef(null) // 定时器引用
    const tradeAmountInputRef = useRef(null)
    const tradeQuantityInputRef = useRef(null)
    /** Xcard 充值：是否已绑卡（与资产页 / 个人中心一致） */
    const xcardHasBindCardRef = useRef(null)
    const [depositUserType, setDepositUserType] = useState(null)
    const [bindCardPopVisible, setBindCardPopVisible] = useState(false)
    const [bindCardPresentKey, setBindCardPresentKey] = useState(0)
    const [bindCardContentKey, setBindCardContentKey] = useState('xcard_bind_card_before_recharge')
    const orderTypeSheetRef = useRef(null)
    const currencySheetRef = useRef(null)
    const orderTypeArrowRotate = useSharedValue(0)
    const currencyArrowRotate = useSharedValue(0)

    const useMsxFeeFromPreference = Boolean(userInfo?.preference?.useMsxFee)
    const [useMsxFee, setUseMsxFee] = useState(useMsxFeeFromPreference)

    useEffect(() => {
        setUseMsxFee(Boolean(userInfo?.preference?.useMsxFee))
    }, [userInfo?.preference?.useMsxFee])

    useEffect(() => {
        orderTypeArrowRotate.value = withTiming(showOrderTypeSheet ? 180 : 0, {
            duration: 180,
        })
    }, [showOrderTypeSheet, orderTypeArrowRotate])

    useEffect(() => {
        currencyArrowRotate.value = withTiming(showCurrencySheet ? 180 : 0, {
            duration: 180,
        })
    }, [showCurrencySheet, currencyArrowRotate])

    const orderTypeArrowAnimatedStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${orderTypeArrowRotate.value}deg` }],
    }))

    const currencyArrowAnimatedStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${currencyArrowRotate.value}deg` }],
    }))

    const toSafeNumber = useCallback((val) => {
        if (typeof val === 'number') return Number.isFinite(val) ? val : 0
        if (typeof val === 'string') {
            const n = Number(String(val).replace(/,/g, '').trim())
            return Number.isFinite(n) ? n : 0
        }
        if (val && typeof val === 'object') {
            const candidates = [
                val.useBalance,
                val.balance,
                val.usdBalance,
                val.amount,
                val.available,
                val.value,
                val.data,
            ]
            for (const c of candidates) {
                const n = toSafeNumber(c)
                if (n > 0) return n
            }
        }
        return 0
    }, [])

    const isSameHoldingLite = useCallback((prev, next) => {
        if (prev === next) return true
        if (!prev || !next) return false
        const keys = [
            'symbol',
            'tokenKey',
            'balance',
            'useBalance',
            'price',
            'amtTotal',
            'pnlAmt',
            'pnlRatio',
            'costPrice',
            'dayclose',
        ]
        return keys.every((k) => String(prev?.[k] ?? '') === String(next?.[k] ?? ''))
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
            // return stonksTermsConfirmation
            return true
        } else {
            // return stonksTermsConfirmation && !notUsTradeTime
            return !notUsTradeTime
        }
    }, [isLoggedIn, priceType, notUsTradeTime, stonksTermsConfirmation])
    const getIsTrade = async () => {
        // MSX 代币全天 24 小时可交易，不受美股休市时段限制，始终允许下单
        setNotUsTradeTime(false)
        setCountdown(undefined)
    }

    const getCoAcctUsdBalance = async () => {
        const res = await coAcctUsdBalance()
        if (res?.extra?.code === 0) {
            const nextBalance = String(toSafeNumber(res.data))
            setCoAcctBalance((prev) => (String(prev) === nextBalance ? prev : nextBalance))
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

    /** 充值前：用户类型 + Xcard 是否绑卡（与资产页一致，切回页面时刷新） */
    useEffect(() => {
        if (!isScreenFocused || !isLoggedIn || !userInfo?.email) {
            if (!isLoggedIn || !userInfo?.email) {
                setDepositUserType(null)
                xcardHasBindCardRef.current = null
            }
            return
        }
        getUserType({ email: userInfo.email })
            .then((res) => {
                setDepositUserType(res?.data?.userType ?? null)
            })
            .catch(() => {
                setDepositUserType(null)
            })
        xcardRechargeRate()
            .then((res) => {
                xcardHasBindCardRef.current = res?.data?.hasBindCard
            })
            .catch(() => {
                xcardHasBindCardRef.current = null
            })
    }, [isScreenFocused, isLoggedIn, userInfo?.email])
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

    const pricePrecision = Math.max(0, Number(currentUS?.pricePrecision ?? 2) || 0)
    const volPrecision = Math.max(0, Number(currentUS?.volPrecision ?? 2) || 0)
    // 成交金额(USDT) = 价格 * 数量，精度取两者之和
    const amountPrecision = pricePrecision + volPrecision

    const resolveTradePriceForCalc = (limitInput) => {
        // 限价优先输入价；市价/兜底：WS ticker > 详情价 > 持仓价
        // 持仓 usSharesObj.price 常为 "0"，不能单独用来换算
        const candidates =
            priceType === 1 && limitInput !== '' && limitInput != null
                ? [limitInput, spotTicker?.latestPrice, currentUS?.price, usSharesObj?.price]
                : [spotTicker?.latestPrice, currentUS?.price, usSharesObj?.price]
        for (const candidate of candidates) {
            const n = Number(candidate)
            if (Number.isFinite(n) && n > 0) return n
        }
        return null
    }

    const handlepriceLimitInput = (value) => {
        const formatted = formatDecimalInput(value, pricePrecision)
        setPriceLimitInput(formatted)
        const tradePrice = resolveTradePriceForCalc(formatted)
        if (isSwapped) {
            if (usSharesInput <= 0) return
            if (!tradePrice) {
                setLegalTenderInput('')
                return
            }
            setLegalTenderInput(
                formatOrderSize(BigNumber(usSharesInput).times(tradePrice), amountPrecision),
            )
        } else {
            if (legalTenderInput <= 0) return
            if (!tradePrice) {
                setUsSharesInput('')
                return
            }
            setUsSharesInput(
                formatOrderSize(BigNumber(legalTenderInput).div(tradePrice), volPrecision) || '',
            )
        }
    }

    const handleLegalTenderInput = (value) => {
        // 市价/限价成交金额(USDT)：pricePrecision + volPrecision
        const formatted = formatDecimalInput(value, amountPrecision)
        setLegalTenderInput(formatted)
        if (formatted) {
            const tradePrice = resolveTradePriceForCalc(priceLimitInput)
            if (!tradePrice) {
                setUsSharesInput('')
                return
            }
            // 卖出（市价/限价）：金额→数量向上取整，且不超过可用持仓
            if (isSwapped) {
                const qtyUp = formatOrderSize(
                    BigNumber(formatted).div(tradePrice),
                    volPrecision,
                    BigNumber.ROUND_UP,
                )
                const available = BigNumber(usSharesObj?.useBalance ?? usSharesObj?.balance ?? 0)
                if (available.gt(0) && BigNumber(qtyUp || 0).gt(available)) {
                    setUsSharesInput(formatOrderSize(available, volPrecision) || '')
                } else {
                    setUsSharesInput(qtyUp || '')
                }
                return
            }
            setUsSharesInput(
                formatOrderSize(BigNumber(formatted).div(tradePrice), volPrecision) || '',
            )
        } else {
            setUsSharesInput('')
        }
    }

    const handleUsSharesInput = (value) => {
        // 数量：volPrecision
        const formatted = formatDecimalInput(value, volPrecision)
        setUsSharesInput(formatted || '')
        if (formatted) {
            const tradePrice = resolveTradePriceForCalc(priceLimitInput)
            if (!tradePrice) {
                setLegalTenderInput('')
                return
            }
            setLegalTenderInput(
                formatOrderSize(BigNumber(formatted).times(tradePrice), amountPrecision),
            )
        } else {
            setLegalTenderInput('')
        }
    }

    const handleDeposit = useCallback(() => {
        requireLogin(
            () => {
                // 1: 老用户 2: Xcard 用户（与资产页充值逻辑一致）统一充值逻辑
                // if (depositUserType == null) return
                if (depositUserType === 1 || xcardHasBindCardRef.current) {
                    navigation.navigate('SelectAssetScreen', { type: 'receive' })
                    return
                }
                setBindCardContentKey('xcard_bind_card_before_recharge')
                setBindCardPresentKey((k) => k + 1)
                setBindCardPopVisible(true)
                // if (xcardHasBindCardRef.current === null) return
                // if (xcardHasBindCardRef.current) {
                //     navigation.navigate('SelectAssetScreen', { type: 'receive' })
                // } else {
                //     setBindCardContentKey('xcard_bind_card_before_recharge')
                //     setBindCardPresentKey((k) => k + 1)
                //     setBindCardPopVisible(true)
                // }
            },
            { stack: 'Stonks100DetailsV2' },
        )
    }, [navigation, requireLogin, depositUserType])

    const pickPositivePrice = useCallback((...candidates) => {
        for (const candidate of candidates) {
            const n = Number(candidate)
            if (Number.isFinite(n) && n > 0) return n
        }
        return 0
    }, [])

    const applyAmountPercent = useCallback(
        (pct) => {
            const roundedPct = Math.round(Number(pct) || 0)
            // StageSlider 在重渲染时会回调当前百分比；拦截「已成功回填」的重复值，避免覆盖输入
            if (lastSliderPctRef.current === roundedPct) return
            if (roundedPct <= 0) {
                lastSliderPctRef.current = roundedPct
                setLegalTenderInput('')
                setUsSharesInput('')
                return
            }

            const ratio = BigNumber(pct).div(100)
            // 优先限价输入 / 行情价，持仓 price 可能为 "0" 不能盖住真实价
            const pxNum =
                priceType === 1
                    ? pickPositivePrice(
                          priceLimitInput,
                          spotTicker?.latestPrice,
                          currentUS?.price,
                          usSharesObj?.price,
                      )
                    : pickPositivePrice(
                          spotTicker?.latestPrice,
                          currentUS?.price,
                          usSharesObj?.price,
                      )

            if (!isSwapped) {
                const buyMax = toSafeNumber(legalTenderObj?.useBalance ?? coAcctBalance)
                const max = BigNumber(buyMax || 0)
                if (max.lte(0)) {
                    // 余额未就绪：不写入 lastSliderPctRef，待数据到达后可重试回填
                    setLegalTenderInput('')
                    setUsSharesInput('')
                    return
                }
                const amtStr = formatOrderSize(max.times(ratio), amountPrecision)
                // 买入主字段是成交金额，不依赖价格
                setLegalTenderInput(amtStr || '')
                if (pxNum > 0) {
                    const shares = formatOrderSize(BigNumber(amtStr || 0).div(pxNum), volPrecision)
                    setUsSharesInput(shares || '')
                } else {
                    setUsSharesInput('')
                }
                lastSliderPctRef.current = roundedPct
            } else {
                const max = BigNumber(usSharesObj.useBalance ?? usSharesObj.balance ?? 0)
                if (max.lte(0)) {
                    setUsSharesInput('')
                    setLegalTenderInput('')
                    return
                }
                const rawVol = max.times(ratio)
                // 数量仍按 volPrecision 截断供数量框使用
                const volStr = formatOrderSize(rawVol, volPrecision)
                setUsSharesInput(volStr || '')
                if (pxNum > 0) {
                    // 成交金额：先用未截断数量×价计算，再截断（避免先截数量导致金额偏小）
                    const usdStr = formatOrderSize(rawVol.times(pxNum), amountPrecision)
                    setLegalTenderInput(usdStr || '')
                } else {
                    setLegalTenderInput('')
                }
                lastSliderPctRef.current = roundedPct
            }
        },
        [
            isSwapped,
            coAcctBalance,
            legalTenderObj?.useBalance,
            usSharesObj,
            currentUS?.price,
            spotTicker?.latestPrice,
            priceType,
            priceLimitInput,
            toSafeNumber,
            pickPositivePrice,
            amountPrecision,
            volPrecision,
        ],
    )
    const handleSliderStageChange = useCallback(
        (idx) => applyAmountPercent(idx * 25),
        [applyAmountPercent],
    )
    const handleSliderPercentChange = useCallback(
        (pct) => {
            // 仅响应“用户正在拖动”时的百分比变化，忽略重渲染带来的被动回调
            // if (!sliderDraggingRef.current) return
            applyAmountPercent(pct)
        },
        [applyAmountPercent],
    )

    const effectivePriceNum = useMemo(() => {
        return priceType === 1
            ? pickPositivePrice(
                  priceLimitInput,
                  spotTicker?.latestPrice,
                  currentUS?.price,
                  usSharesObj?.price,
              )
            : pickPositivePrice(spotTicker?.latestPrice, currentUS?.price, usSharesObj?.price)
    }, [
        priceType,
        priceLimitInput,
        usSharesObj?.price,
        currentUS?.price,
        spotTicker?.latestPrice,
        pickPositivePrice,
    ])

    const currentPriceNum = useMemo(() => {
        return pickPositivePrice(spotTicker?.latestPrice, currentUS?.price, usSharesObj?.price)
    }, [spotTicker?.latestPrice, usSharesObj?.price, currentUS?.price, pickPositivePrice])

    const buyAvailable = useMemo(
        () => toSafeNumber(legalTenderObj?.useBalance ?? coAcctBalance),
        [legalTenderObj?.useBalance, coAcctBalance, toSafeNumber],
    )

    const buyableQtyText = useMemo(() => {
        // 可买数量：
        // - 市价买入：可用余额 / 当前价
        // - 限价买入：可用余额 / 输入限价
        if (isSwapped || buyAvailable <= 0) return '--'
        const buyPriceNum =
            priceType === 1 ? Number(priceLimitInput || 0) : Number(currentPriceNum || 0)
        if (!Number.isFinite(buyPriceNum) || buyPriceNum <= 0) return '--'
        const q = BigNumber(buyAvailable)
            .div(buyPriceNum)
            .decimalPlaces(2, BigNumber.ROUND_DOWN)
            .toFixed(2)
        if (!q || Number(q) <= 0) return '--'
        return usSharesObj?.symbol ? `${q} ${usSharesObj.symbol}` : q
    }, [isSwapped, buyAvailable, currentPriceNum, priceType, priceLimitInput, usSharesObj?.symbol])

    // 可卖专用最新价：优先 spot WS ticker，其次详情价 / 持仓价
    const sellLatestPriceNum = useMemo(() => {
        const p = Number(spotTicker?.latestPrice || currentUS?.price || usSharesObj?.price || 0)
        return Number.isFinite(p) ? p : 0
    }, [spotTicker?.latestPrice, currentUS?.price, usSharesObj?.price])

    const sellQuoteText = useMemo(() => {
        // 可卖金额：
        // - 市价卖出：持仓数量 * 最新价
        // - 限价卖出：持仓数量 * 输入限价
        if (!isSwapped) return '--'
        const sellPriceNum = priceType === 1 ? Number(priceLimitInput || 0) : sellLatestPriceNum
        if (!Number.isFinite(sellPriceNum) || sellPriceNum <= 0) return '--'
        const holdQty = toSafeNumber(usSharesObj?.useBalance ?? usSharesObj?.balance ?? 0)
        if (holdQty <= 0) return '--'
        const q = BigNumber(holdQty)
            .times(sellPriceNum)
            .decimalPlaces(2, BigNumber.ROUND_DOWN)
            .toFixed(2)
        if (!q || Number(q) <= 0) return '--'
        return `${q} USDT`
    }, [
        isSwapped,
        priceType,
        priceLimitInput,
        sellLatestPriceNum,
        usSharesObj?.useBalance,
        usSharesObj?.balance,
        toSafeNumber,
    ])

    const handlePlaceOrder = () => {
        Keyboard.dismiss()
        requireLogin(
            async () => {
                setBuyLoading(true)
                // if (!stonksTermsConfirmation) {
                //     showAlert(t('terms_and_conditions_notice'), { type: 'warning' })
                //     setBuyLoading(false)
                //     return
                // }
                // if (biometricIdentification) authentication()
                try {
                    // 币币合约交易不进行kyc检查
                    // if (ENABLE_NEW_KYC_CHECK) {
                    //     const kycPassed = await ensureKycPassed()
                    //     console.log('[ kycPassed ] >', kycPassed)
                    //     if (!kycPassed) {
                    //         setBuyLoading(false)
                    //         return
                    //     }
                    // }

                    const isMarketOrder = priceType === 0
                    const marketUsesAmount = isMarketOrder && marketInputMode === 'amount'
                    const marketUsesQuantity = isMarketOrder && marketInputMode === 'quantity'

                    if (marketUsesAmount || (!isMarketOrder && !isSwapped)) {
                        if (!legalTenderInput || Number(legalTenderInput) <= 0) {
                            setBuyLoading(false)
                            tradeAmountInputRef.current?.focus()
                            toast.show({
                                message: t('stonks_please_enter_amount'),
                                type: 'error',
                            })
                            return
                        }
                    } else if (marketUsesQuantity || (!isMarketOrder && isSwapped)) {
                        if (!usSharesInput || Number(usSharesInput) <= 0) {
                            setBuyLoading(false)
                            tradeQuantityInputRef.current?.focus()
                            toast.show({
                                message: t('stonks_please_enter_amount'),
                                type: 'error',
                            })
                            return
                        }
                    }

                    if (priceType === 1 && !priceLimitInput) {
                        setBuyLoading(false)
                        toast.show({
                            message: t('stonks_trade_input_price'),
                            type: 'error',
                        })
                        return
                    }

                    let orderPrice
                    let orderVol
                    let orderAmt

                    if (isMarketOrder) {
                        // 市价：买卖都用最新价（与滑杆 / 可买可卖同源）
                        const marketPrice = currentPriceNum
                        if (!(Number.isFinite(marketPrice) && marketPrice > 0)) {
                            setBuyLoading(false)
                            toast.show({
                                message: i18n.language?.startsWith('zh')
                                    ? '无法获取最新价'
                                    : 'Unable to get latest price',
                                type: 'error',
                            })
                            return
                        }

                        if (marketInputMode === 'amount') {
                            orderAmt = Number(legalTenderInput)
                            if (isSwapped) {
                                // 市价卖出：金额→数量向上取整，且不超过可用持仓
                                let qtyUp = formatOrderSize(
                                    BigNumber(orderAmt).div(marketPrice),
                                    volPrecision,
                                    BigNumber.ROUND_UP,
                                )
                                const available = BigNumber(
                                    usSharesObj?.useBalance ?? usSharesObj?.balance ?? 0,
                                )
                                if (available.gt(0) && BigNumber(qtyUp || 0).gt(available)) {
                                    qtyUp = formatOrderSize(available, volPrecision) || ''
                                }
                                orderVol = Number(qtyUp)
                            } else {
                                orderVol = Number(
                                    formatOrderSize(
                                        BigNumber(orderAmt).div(marketPrice),
                                        volPrecision,
                                    ),
                                )
                            }
                        } else {
                            orderVol = Number(usSharesInput)
                            orderAmt = Number(
                                formatOrderSize(
                                    BigNumber(orderVol).times(marketPrice),
                                    amountPrecision,
                                ),
                            )
                        }

                        if (!(orderVol > 0 && orderAmt > 0)) {
                            setBuyLoading(false)
                            toast.show({
                                message: t('stonks_please_enter_amount'),
                                type: 'error',
                            })
                            return
                        }

                        orderPrice = marketPrice
                    } else {
                        orderPrice = priceLimitInput || usSharesObj.price
                        orderVol = isSwapped ? usSharesInput : 0
                        orderAmt = isSwapped ? 0 : Number(legalTenderInput)
                    }

                    const res = await stockTrade({
                        symbol: usSharesObj.symbol,
                        side: isSwapped ? 'SELL' : 'BUY',
                        price: orderPrice,
                        vol: orderVol,
                        amt: orderAmt,
                        entrustType: isMarketOrder ? 2 : 1, // 委托类型：1 limit，2 market
                        useMsxFee,
                    })
                    if (res.extra.code == 0) {
                        toast.show({
                            message:
                                priceType === 0
                                    ? t('swaptrade_orders_text_details_success')
                                    : t('stonks_order_placed'),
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

    // 已下架优先于休市中：status=2 下架；其余沿用旧兜底（非交易且无开盘时间）
    const isDelisted = useMemo(() => {
        if (priceType !== 0) return false
        if (delistedFromStockDetail(currentUS)) return true
        return notUsTradeTime && !countdown
    }, [priceType, currentUS, notUsTradeTime, countdown])
    const isMarketClosed = useMemo(() => {
        if (priceType !== 0) return false
        if (isDelisted) return false
        return notUsTradeTime && !!countdown
    }, [priceType, isDelisted, notUsTradeTime, countdown])
    /** 现货休市（与左侧提示条同条件）时右侧最新成交区略低于左侧量高 */
    const recentTradesHeight =
        leftPanelHeight > 0
            ? Math.max(
                  1,
                  leftPanelHeight - (isMarketClosed && !isDelisted ? scaleUpVertical(4) : 0),
              )
            : undefined
    const isOrderDisabled = !handleSwap || buyLoading
    const isStatusDisabled = isMarketClosed || isDelisted

    const orderButtonLabel = isStatusDisabled
        ? isDelisted
            ? t('stonks_delisted_short')
            : t('stonks_market_closed_short')
        : !isLoggedIn
          ? `${t('commonall_modal_btn_sign_in')}/${t('commonall_modal_btn_log_in')}`
          : !isSwapped
            ? `${t('swaptrade_home_txs_buy')}  ${usSharesObj?.symbol ? `${usSharesObj.symbol}` : ''}`
            : `${t('swaptrade_home_txs_sell')}  ${usSharesObj?.symbol ? `${usSharesObj.symbol}` : ''}`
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
            const res = await stockMySpotPos({
                symbol: '',
                userId: 1,
                stockType: CRYPTO_SPOT_STOCK_TYPE,
            })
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
            const nextLegal = foundLegal ?? defaultLegal
            const nextUs = foundUsShares ?? defaultUsShares
            setLegalTenderObj((prev) => (isSameHoldingLite(prev, nextLegal) ? prev : nextLegal))
            setUsSharesObj((prev) => (isSameHoldingLite(prev, nextUs) ? prev : nextUs))
        } catch (error) {
            console.error('getStockMyAcctPos error:', error)
        } finally {
            setHasSymbol(false)
        }
    }

    useEffect(() => {
        if (!isScreenFocused) return
        const openSearch = () => searchListModelOpen()
        emitter.on('OPEN_RWA_SEARCH', openSearch)
        return () => {
            emitter.off('OPEN_RWA_SEARCH', openSearch)
        }
    }, [searchListModelOpen, isScreenFocused])

    useEffect(() => {
        setPriceLimitInput('')
        lastSliderPctRef.current = -1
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

    const symbolLabel = usSharesObj?.symbol ? `${usSharesObj.symbol}` : ''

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
            <View style={styles.columnsRow}>
                <VStack
                    style={styles.panelNew}
                    onLayout={(e) => {
                        const h = Math.ceil(e.nativeEvent.layout.height)
                        if (h > 0) setLeftPanelHeight(h)
                    }}
                >
                    {/* 买入/卖出 */}
                    <View style={styles.buySellRow} className="bg-[--background-color-bg-rh]">
                        <Pressable
                            onPress={() => {
                                setIsSwapped(false)
                                setLegalTenderInput('')
                                setUsSharesInput('')
                                lastSliderPctRef.current = -1
                            }}
                            className={
                                !isSwapped
                                    ? theme === 'light'
                                        ? 'bg-[#DAF2DB]'
                                        : 'bg-[#113112]'
                                    : 'bg-transparent'
                            }
                            style={styles.buySellSide}
                        >
                            <AppText
                                className={
                                    !isSwapped
                                        ? 'text-[--color-text]'
                                        : 'text-[--color-text-subtle]'
                                }
                                style={styles.buySellSideText}
                                fontFamily="medium"
                            >
                                {t('swaptrade_home_txs_buy')}
                            </AppText>
                        </Pressable>
                        <Pressable
                            onPress={() => {
                                setIsSwapped(true)
                                setLegalTenderInput('')
                                setUsSharesInput('')
                                lastSliderPctRef.current = -1
                            }}
                            className={
                                isSwapped
                                    ? theme === 'light'
                                        ? 'bg-[#F9E4DA]'
                                        : 'bg-[#432010]'
                                    : 'bg-transparent'
                            }
                            style={styles.buySellSide}
                        >
                            <AppText
                                className={
                                    isSwapped ? 'text-[--color-text]' : 'text-[--color-text-subtle]'
                                }
                                style={styles.buySellSideText}
                                fontFamily="medium"
                            >
                                {t('swaptrade_home_txs_sell')}
                            </AppText>
                        </Pressable>
                    </View>

                    {/* 委托类型 */}
                    <Pressable
                        onPress={() => orderTypeSheetRef.current?.open()}
                        style={styles.fieldCard}
                        className="bg-[--color-background-primary50]"
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.fieldCardMainText}
                            fontFamily="regular"
                        >
                            {priceType === 0 ? t('stonks_market_order') : t('stonks_limit_order')}
                        </AppText>
                        <Animated.View style={orderTypeArrowAnimatedStyle}>
                            <Icon
                                size={scaleUp(18)}
                                className="text-[--color-text]"
                                icon="&#xe62a;"
                            />
                        </Animated.View>
                    </Pressable>

                    {priceType === 0 ? (
                        <>
                            {/* 市价 - 占位 */}
                            <View
                                style={styles.fieldCard}
                                className={
                                    theme === 'light'
                                        ? 'bg-[--color-background-primary100]'
                                        : 'bg-[--color-background-primary50]'
                                }
                            >
                                <AppText
                                    className="text-[--color-text-subtle]"
                                    style={styles.marketPricePlaceholder}
                                    fontFamily="regular"
                                >
                                    {t('swaptrade_modal_dialog_option_market')}
                                </AppText>
                            </View>
                            {/* 成交金额/数量 */}
                            <FloatingTextInput
                                ref={
                                    marketInputMode === 'amount'
                                        ? tradeAmountInputRef
                                        : tradeQuantityInputRef
                                }
                                label={
                                    marketInputMode === 'amount'
                                        ? t('rwa_currency_unit_amt')
                                        : t('rwa_currency_unit_qty')
                                }
                                containerStyle={styles.floatInput}
                                labelStyle={styles.labelStyle}
                                value={
                                    marketInputMode === 'amount' ? legalTenderInput : usSharesInput
                                }
                                onChangeText={(text) => {
                                    if (marketInputMode === 'amount') {
                                        handleLegalTenderInput(text)
                                    } else {
                                        handleUsSharesInput(text)
                                    }
                                }}
                                inputFieldProps={{
                                    maxLength: getDecimalInputMaxLength(
                                        marketInputMode === 'amount'
                                            ? legalTenderInput
                                            : usSharesInput,
                                        marketInputMode === 'amount'
                                            ? amountPrecision
                                            : volPrecision,
                                    ),
                                }}
                                className="bg-[--background-color-bg-rh]"
                                style={{
                                    marginBottom: priceType !== 1 ? scaleUpVertical(8) : 0,
                                }}
                                rightElement={
                                    <Pressable
                                        onPress={() => currencySheetRef.current?.open()}
                                        style={styles.currencySelector}
                                    >
                                        <AppText
                                            className="text-[--color-text] font-[400]"
                                            style={styles.currencySelectorText}
                                            fontFamily="regular"
                                            useFontForAllLanguages
                                        >
                                            {marketInputMode === 'amount' ? 'USDT' : symbolLabel}
                                        </AppText>
                                        <Animated.View style={currencyArrowAnimatedStyle}>
                                            <Icon
                                                size={scaleUp(18)}
                                                className="text-[--color-text]"
                                                icon="&#xe62a;"
                                            />
                                        </Animated.View>
                                    </Pressable>
                                }
                            />
                        </>
                    ) : (
                        <>
                            {/* 限价 - 价格(USDT) */}
                            <FloatingTextInput
                                label={`${t('rwa_price_label')} (USDT)`}
                                value={priceLimitInput}
                                containerStyle={styles.floatInput}
                                labelStyle={styles.labelStyle}
                                onChangeText={(val) => handlepriceLimitInput(val)}
                                inputFieldProps={{
                                    maxLength: getDecimalInputMaxLength(
                                        priceLimitInput,
                                        pricePrecision,
                                    ),
                                }}
                                style={styles.marketAmountInput}
                                className="!bg-[--background-color-bg-rh]"
                            />
                            {/* 限价 - 数量 */}
                            <FloatingTextInput
                                ref={tradeQuantityInputRef}
                                label={t('rwa_currency_unit_qty')}
                                value={usSharesInput}
                                containerStyle={styles.floatInput}
                                labelStyle={styles.labelStyle}
                                onChangeText={(text) => handleUsSharesInput(text)}
                                inputFieldProps={{
                                    maxLength: getDecimalInputMaxLength(
                                        usSharesInput,
                                        volPrecision,
                                    ),
                                }}
                                style={styles.marketAmountInput}
                                className="!bg-[--background-color-bg-rh]"
                                rightElement={
                                    <AppText
                                        className="text-[--color-text] font-[500]"
                                        style={styles.currencySelectorText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {symbolLabel}
                                    </AppText>
                                }
                            />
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
                        style={{
                            height: 36,
                            paddingTop: scaleUpVertical(8),
                            marginBottom: scaleUpVertical(8),
                        }}
                    />

                    {/* 限价模式下的成交金额 */}
                    {priceType === 1 && (
                        <FloatingTextInput
                            ref={tradeAmountInputRef}
                            label={t('rwa_currency_unit_amt')}
                            value={legalTenderInput}
                            containerStyle={styles.floatInput}
                            labelStyle={styles.labelStyle}
                            onChangeText={(text) => handleLegalTenderInput(text)}
                            inputFieldProps={{
                                maxLength: getDecimalInputMaxLength(
                                    legalTenderInput,
                                    amountPrecision,
                                ),
                            }}
                            className="!bg-[--background-color-bg-rh] !mb-4"
                            rightElement={
                                <AppText
                                    className="text-[--color-text] font-[500]"
                                    style={styles.currencySelectorText}
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    USDT
                                </AppText>
                            }
                        />
                    )}

                    {/* 手续费抵扣 */}
                    <FeeDeduction
                        symbol={usSharesObj?.symbol || currentUS?.symbol || '--'}
                        isSpot={true}
                        enabled={useMsxFee}
                        onChange={setUseMsxFee}
                    />

                    {/* 可用 */}
                    <HStack className="items-center justify-between w-full" style={styles.infoLine}>
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={styles.metaLabel}
                            fontFamily="regular"
                        >
                            {t('account_asset_available')}
                        </AppText>
                        <HStack className="items-center" style={styles.availableRight}>
                            <AppText
                                className="text-[--color-text]"
                                style={styles.infoValue}
                                fontFamily="regular"
                                useFontForAllLanguages
                            >
                                {isSwapped
                                    ? formatNumberWithCommasFixed2(
                                          usSharesObj?.useBalance ?? usSharesObj?.balance,
                                          '0.00',
                                          2,
                                      )
                                    : formatNumberWithCommasFixed2(buyAvailable, '0.00', 2)}
                                {isSwapped && usSharesObj.symbol
                                    ? ` ${usSharesObj.symbol}`
                                    : ' USDT'}
                            </AppText>
                            {!isSwapped && (
                                <Pressable
                                    hitSlop={8}
                                    onPress={handleDeposit}
                                    style={styles.plusBtn}
                                    className="items-center justify-center"
                                >
                                    <DepositIcon size={scaleUp(16)} />
                                </Pressable>
                            )}
                        </HStack>
                    </HStack>

                    {/* 可买/可卖 */}
                    <HStack className="items-center justify-between w-full" style={styles.infoLine}>
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={styles.metaLabel}
                            fontFamily="regular"
                        >
                            {isSwapped ? t('xcard_sellable') : t('xcard_buyable')}
                        </AppText>
                        <AppText
                            className="text-[--color-text]"
                            style={styles.infoValue}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {isSwapped ? sellQuoteText : buyableQtyText}
                        </AppText>
                    </HStack>

                    {/* 非交易时段提示 */}
                    {isMarketClosed && !isDelisted && (
                        <View
                            className=" bg-[--background-color-bg-tip]"
                            style={styles.tradeTimeBanner}
                        >
                            <View className="flex-row items-center gap-2">
                                <Icon
                                    size={scaleUp(16)}
                                    className="text-[#FDBE54]"
                                    icon="&#xe601;"
                                />
                                <AppText
                                    className="text-[--color-text] font-[500]"
                                    fontFamily="medium"
                                >
                                    {t('stonks_market_closed_short')}
                                </AppText>
                            </View>
                            <View className="flex flex-col" style={styles.tradeTimeTextGroup}>
                                <View
                                    className="font-[500] flex-row flex-wrap items-center"
                                    style={styles.flexShrink}
                                >
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.countdownLabel}
                                        fontFamily="regular"
                                    >
                                        {t('stonks_market_countdown_open')}:
                                    </AppText>
                                    <CountDown times={countdown} />
                                </View>
                                <AppText
                                    className="text-[--color-text-subtle]"
                                    style={styles.tradeTimeText}
                                    fontFamily="regular"
                                >
                                    {t('stonks_next_trading_session')}
                                </AppText>
                            </View>
                        </View>
                    )}

                    {/* 下单按钮 */}
                    <AppButton
                        className={
                            isStatusDisabled
                                ? 'bg-[--color-text-placeholder]'
                                : !isLoggedIn
                                  ? 'bg-[--color-text]'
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
                        <AppText
                            style={[
                                styles.orderButtonText,
                                isSwapped && styles.orderButtonTextSell,
                            ]}
                            className={
                                isStatusDisabled
                                    ? 'text-[--color-text-subtle-weak]'
                                    : !isLoggedIn && !isStatusDisabled
                                      ? 'text-[--color-text-high]'
                                      : 'text-[#FFF]'
                            }
                            fontFamily="medium"
                        >
                            {orderButtonLabel}
                        </AppText>
                    </AppButton>
                    {/* <HStack className="items-center" style={styles.termsRow}>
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
                        <AppText className="text-[--color-text]" fontFamily="regular">
                            {t('stonks_terms_confirmation')}
                        </AppText>
                    </Pressable>
                </HStack> */}
                </VStack>

                <MsxSpotOrderBook
                    symbol={currentUS?.symbol}
                    height={recentTradesHeight}
                    // 盘口 mid：优先订单簿侧 @ticker；否则与顶栏同源（HTTP market/ticker close → 详情价）
                    currentPrice={spotTicker?.latestPrice ?? currentUS?.price}
                    pricePrecision={currentUS?.pricePrecision}
                    steps={orderBookSteps}
                    selectedStep={orderBookSelectedStep}
                    setSelectedStep={setOrderBookSelectedStep}
                    asks={orderBookAsks}
                    bids={orderBookBids}
                    latestPrice={orderBookLatestPrice}
                    serverAggregated={orderBookServerAggregated}
                />
            </View>

            {/* 订单类型 */}
            <BottomCard
                ref={orderTypeSheetRef}
                scrollEnabled={false}
                enableDynamicSizing
                handleChanges={setShowOrderTypeSheet}
                handleAnimate={setShowOrderTypeSheet}
                handleDismiss={() => setShowOrderTypeSheet(false)}
                name="stonksOrderTypePicker"
            >
                <AppText
                    className="text-[--color-text] font-[600]"
                    style={styles.sheetCenterTitle}
                    fontFamily="semibold"
                >
                    {t('rwa_order_type_title')}
                </AppText>
                <Pressable
                    onPress={() => {
                        setPriceType(1)
                        orderTypeSheetRef.current?.close()
                        lastSliderPctRef.current = -1
                    }}
                    style={styles.sheetOptionRow}
                >
                    <View style={styles.sheetOptionLeft}>
                        <AppText
                            className="text-[--color-text] font-[500]"
                            style={styles.sheetOptionTitle}
                            fontFamily="medium"
                        >
                            {t('stonks_limit_order')}
                        </AppText>
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={styles.sheetOptionDesc}
                            fontFamily="regular"
                        >
                            {t('rwa_limit_order_desc')}
                        </AppText>
                    </View>
                    {priceType === 1 && <ChooseIcon size={scaleUp(16)} />}
                </Pressable>
                <Pressable
                    onPress={() => {
                        setPriceType(0)
                        orderTypeSheetRef.current?.close()
                        lastSliderPctRef.current = -1
                    }}
                    style={styles.sheetOptionRow}
                >
                    <View style={styles.sheetOptionLeft}>
                        <AppText
                            className="text-[--color-text] font-[500]"
                            style={styles.sheetOptionTitle}
                            fontFamily="medium"
                        >
                            {t('stonks_market_order')}
                        </AppText>
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={styles.sheetOptionDesc}
                            fontFamily="regular"
                        >
                            {t('rwa_market_order_desc')}
                        </AppText>
                    </View>
                    {priceType === 0 && <ChooseIcon size={scaleUp(16)} />}
                </Pressable>
            </BottomCard>

            {/* 货币单位 */}
            <BottomCard
                ref={currencySheetRef}
                scrollEnabled={false}
                enableDynamicSizing
                handleChanges={setShowCurrencySheet}
                handleAnimate={setShowCurrencySheet}
                handleDismiss={() => setShowCurrencySheet(false)}
                name="stonksCurrencyUnitPicker"
            >
                <AppText
                    className="text-[--color-text] font-[600]"
                    style={styles.sheetCenterTitle}
                    fontFamily="semibold"
                >
                    {t('rwa_currency_unit_title')}
                </AppText>
                <Pressable
                    onPress={() => {
                        setMarketInputMode('amount')
                        currencySheetRef.current?.close()
                        setLegalTenderInput('')
                        setUsSharesInput('')
                        lastSliderPctRef.current = -1
                    }}
                    style={styles.sheetOptionRow}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetOptionTitle}
                        fontFamily="regular"
                    >
                        {t('rwa_currency_unit_amt')} (USDT)
                    </AppText>
                    {marketInputMode === 'amount' && <ChooseIcon size={scaleUp(16)} />}
                </Pressable>
                <Pressable
                    onPress={() => {
                        setMarketInputMode('quantity')
                        currencySheetRef.current?.close()
                        setLegalTenderInput('')
                        setUsSharesInput('')
                        lastSliderPctRef.current = -1
                    }}
                    style={styles.sheetOptionRow}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetOptionTitle}
                        fontFamily="regular"
                    >
                        {t('rwa_currency_unit_qty')} ({symbolLabel})
                    </AppText>
                    {marketInputMode === 'quantity' && <ChooseIcon size={scaleUp(16)} />}
                </Pressable>
            </BottomCard>
            <Actionsheet
                isOpen={searchListModel}
                snapPoints={[80]}
                onClose={() => searchListModelClose()}
            >
                <ActionsheetBackdrop className="bg-[#000000]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator
                            className="bg-[--color-icon-weak]"
                            style={styles.dragIndicator}
                        />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="items-center justify-between w-full">
                            <AppText
                                className="text-[--color-text] font-[500]"
                                style={styles.sheetTitle}
                                fontFamily="medium"
                            >
                                RAW
                            </AppText>
                        </HStack>

                        <Separator />

                        <SearchStonksList
                            navigation={navigation}
                            close={searchListModelClose}
                            onItemPress={(item) => {
                                if (!item?.symbol) return
                                navigation.navigateToBottomTab('ContractPage', {
                                    mode: 'spot',
                                    symbol: item.symbol,
                                })
                            }}
                        />
                    </View>
                </ActionsheetContent>
            </Actionsheet>
            <Actionsheet
                isOpen={termsOfUsModel}
                snapPoints={[80]}
                onClose={() => termsOfUsModelClose()}
            >
                <ActionsheetBackdrop className="bg-[#000000]" />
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
                            <AppText
                                className="text-[--color-text] font-[500]"
                                style={styles.sheetTitle}
                                fontFamily="medium"
                            >
                                {t('stonks_terms_title')}
                            </AppText>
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
            <CardBindingPop
                open={bindCardPopVisible}
                presentKey={bindCardPresentKey}
                onClose={() => setBindCardPopVisible(false)}
                onConfirm={() => {
                    setBindCardPopVisible(false)
                    navigation.navigate('BottomTabs', { screen: 'Wallet' })
                }}
                content={t(bindCardContentKey)}
            />
        </View>
    )
})

const styles = StyleSheet.create({
    root: {
        paddingHorizontal: scaleUp(16),
        // paddingTop: scaleUpVertical(8),
    },
    columnsRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: scaleUp(6),
    },
    panelNew: {
        width: scaleUp(214),
        paddingBottom: scaleUpVertical(8),
    },
    buySellRow: {
        flexDirection: 'row',
        borderRadius: scaleUp(8),
        padding: scaleUp(3),
        height: scaleUpVertical(36),
    },
    buySellSide: {
        flex: 1,
        // height: scaleUpVertical(36),
        borderRadius: scaleUp(6),
        alignItems: 'center',
        justifyContent: 'center',
    },
    buySellSideText: {
        fontSize: scaleUpFont(14),
        fontWeight: '500',
    },
    fieldCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: scaleUpVertical(40),
        borderRadius: scaleUp(8),
        paddingLeft: scaleUp(14),
        paddingRight: scaleUp(7),
        paddingVertical: scaleUpVertical(10),
        marginTop: scaleUpVertical(8),
    },
    fieldCardMainText: {
        fontSize: scaleUpFont(14),
        fontWeight: '500',
    },
    marketPricePlaceholder: {
        fontSize: scaleUpFont(14),
        fontWeight: '500',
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
    marketAmountInput: {
        fontSize: scaleUpFont(14),
        fontWeight: '400',
        // backGroundColor: 'var(--background-color-bg-rh)',
    },
    metaLabel: {
        fontSize: scaleUpFont(13),
        lineHeight: scaleUpFont(18),
    },
    infoFirstLine: {
        marginBottom: scaleUpVertical(20),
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
        lineHeight: scaleUpFont(18),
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
        marginBottom: scaleUpVertical(12),
        borderRadius: scaleUp(8),
        paddingHorizontal: scaleUp(12),
        paddingVertical: scaleUpVertical(8),
        fontSize: scaleUpFont(14),
    },
    tradeTimeTextGroup: {
        flexShrink: 1,
        fontSize: scaleUpFont(14),
        gap: scaleUpVertical(4),
    },
    countdownLabel: {
        fontSize: scaleUpFont(14),
        marginRight: scaleUp(8),
    },
    tradeTimeText: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(18),
    },
    orderButton: {
        width: '100%',
        height: scaleUpVertical(36),
        // marginTop: scaleUpVertical(14),
        borderRadius: scaleUp(999),
        alignItems: 'center',
        justifyContent: 'center',
    },
    orderButtonDisabled: {
        opacity: 0.5,
    },
    orderButtonText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(24),
        fontWeight: '500',
    },
    orderButtonTextSell: {},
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
        paddingVertical: scaleUpVertical(14),
        // borderBottomWidth: StyleSheet.hairlineWidth,
        // borderBottomColor: 'rgba(255,255,255,0.06)',
    },
    sheetOptionLeft: {
        flex: 1,
    },
    sheetOptionTitle: {
        fontSize: scaleUpFont(16),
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
    bottomSpace: {
        height: scaleUpVertical(1),
        marginBottom: scaleUpVertical(20),
        marginTop: scaleUpVertical(20),
    },
    floatInput: {
        height: scaleUpVertical(40),
        borderRadius: scaleUp(8),
        // paddingHorizontal: scaleUp(14),
        paddingLeft: scaleUp(14),
        paddingRight: scaleUp(7),
        marginTop: scaleUp(8),
    },
    labelStyle: {
        fontSize: scaleUpFont(14),
    },
})

export default Transaction
