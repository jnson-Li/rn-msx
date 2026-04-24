import { View, Pressable, TouchableOpacity, Platform } from 'react-native'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import StepSelector from '@/components/StepSelector'
import Icon from '@/components/Icon'
import React, { useEffect, useMemo, useRef, useState, useCallback, use } from 'react'
import ContractPositionBuyDialog from '@/views/contract/components/ContractPositionBuyDialog'
import ContractPositionSellDialog from '@/views/contract/components/ContractPositionSellDialog'
import ContractOrderCurrencyDialog from '@/views/contract/components/ContractOrderCurrencyDialog'
import Button from '@/components/Button'
import { proportStyles } from '@/styles/proportStyles'
import { useDispatch, useSelector, shallowEqual } from 'react-redux'
import { useToast } from '@/hooks/useToast.jsx'
import { formatDecimalInput, truncateDecimals, truncateDecimals2 } from '@/utils/utils'
import { calculateActualMargin } from '@/views/contract/utils'
import { useTranslation } from 'react-i18next'
import { pubSub } from '@/views/contract/utils/pubsub'
import { useIsFocused } from '@react-navigation/native'
import { useRequireLogin } from '@/hooks/useRequireLogin.js'
import { queryKycStatus } from '@/api/us-trade'
import Separator from '@/components/Separator'
import IdVerificationModal from '@/views/stonks100-details/components/IdVerificationModal'
import { scale } from '@/utils/size-matters'
import { useAppFontStyle } from '@/components/AppText'
import AppText from '@/components/AppText'
const selectContractData = (state) => ({
    symbol: state.contract.currentContract?.symbol,
    price: state.contract.currentContract?.price,
    holdMarginRate: state.contract.currentContract?.holdMarginRate,
    leverage: state.contract.contractUserConfig?.leverage,
    marginMode: state.contract.contractUserConfig?.marginMode,
})

const selectBalance = (state) => state.contract.contractPublicInfo?.balance

const ORDER_MARGIN_PERCENT_STEPS = Object.freeze([0, 25, 50, 75, 100])

// 计算强平价  避免每次渲染重建
const calculateLiquidationPricesHelper = (
    price,
    totalAmount,
    holdMarginRate,
    balance,
    marginMode,
    leverage,
) => {
    if (!price || !totalAmount || !holdMarginRate) {
        return { longPrice: '', shortPrice: '' }
    }

    const openPrice = parseFloat(price)
    const openValue = parseFloat(totalAmount)
    const holdMarginRateValue = parseFloat(holdMarginRate)
    const maintainMargin = openValue * holdMarginRateValue

    let totalMargin = 0
    if (marginMode === 1) {
        totalMargin = balance ? parseFloat(balance) : 0
    } else {
        const margin = calculateActualMargin(
            Number(totalAmount),
            Number(leverage) || 1,
        )?.actualMargin
        totalMargin = margin ? margin : 0
    }

    let longLiquidationPrice = openPrice * (1 - (totalMargin - maintainMargin) / openValue)
    let shortLiquidationPrice = openPrice * (1 + (totalMargin - maintainMargin) / openValue)

    if (
        isNaN(longLiquidationPrice) ||
        !isFinite(longLiquidationPrice) ||
        longLiquidationPrice <= 0
    ) {
        longLiquidationPrice = 0
    }
    if (
        isNaN(shortLiquidationPrice) ||
        !isFinite(shortLiquidationPrice) ||
        shortLiquidationPrice <= 0
    ) {
        shortLiquidationPrice = 0
    }

    return {
        longPrice: String(longLiquidationPrice),
        shortPrice: String(shortLiquidationPrice),
    }
}
// 用户输入状态
const useOrderInput = (initialValue = {}) => {
    const [userInputInfo, setUserInputInfo] = useState(initialValue)
    // console.log('userInputInfo??????????????????', userInputInfo)
    const updateField = useCallback((field, value) => {
        setUserInputInfo((prev) => ({
            ...prev,
            [field]: value,
        }))
    }, [])

    const updateMultipleFields = useCallback((updates) => {
        setUserInputInfo((prev) => ({
            ...prev,
            ...updates,
        }))
    }, [])

    return [userInputInfo, updateField, updateMultipleFields, setUserInputInfo]
}
// 余额组件
const BalanceDisplay = React.memo(({ isFocused, onChangeBalance }) => {
    const [availableBalance, setAvailableBalance] = useState(0)
    const unsubscribe = useRef(null)
    useEffect(() => {
        if (!isFocused) return
        unsubscribe.current = pubSub.subscribe('balanceData', (data) => {
            // console.log('balanceData', data)
            setAvailableBalance(data?.availableBalance)
            onChangeBalance(data?.availableBalance)
        })
        return () => {
            unsubscribe.current && unsubscribe.current()
        }
    }, [isFocused])
    return (
        <VStack className="flex-row items-center">
            <Icon size={scale(12)} color="--color-text" icon="&#xe653;" />
            <AppText
                fontFamily="medium"
                className="text-[--color-text] ml-2 font-[500] text-[12px]"
                useFontForAllLanguages
            >
                {truncateDecimals2(availableBalance, 2)} USDT
            </AppText>
        </VStack>
    )
})
// 价格输入组件 - 抽离出来避免重渲染
const PriceInput = React.memo(({ orderType, price, onPriceChange, onSetLatestPrice, t }) => {
    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })
    return (
        <>
            <AppText
                fontFamily="medium"
                className="text-[--color-text-primary] text-[14px] font-[500]"
            >
                {t('investment_price')} (USDT)
            </AppText>
            {orderType === 'limit' && (
                <VStack key="limit-order" space="md" className="flex-row justify-between pt-3">
                    <View className="bg-[--color-background-primary100] px-[16px] py-[8px] rounded-[6] flex-1">
                        <Input
                            variant="outline"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            className="w-full border-0 h-[25px] ml-[-10px] flex-1"
                        >
                            <InputField
                                placeholder={t('swaptrade_pricechart_price_tooltip_desc')}
                                keyboardType="numeric"
                                maxLength={15}
                                style={[inputFontStyle]}
                                value={price}
                                placeholderTextColor="#afafaf"
                                onChangeText={onPriceChange}
                                className="text-[--color-text]"
                            />
                        </Input>
                    </View>
                    <Pressable onPress={onSetLatestPrice}>
                        <View className="bg-[--color-background-primary100] h-[44] rounded-[6]">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] text-[14px] px-[16px] py-[12px]"
                            >
                                {t('chart_tooltip_triggerprice_lastprice')}
                            </AppText>
                        </View>
                    </Pressable>
                </VStack>
            )}
            {orderType === 'market' && (
                <View
                    key="market-order"
                    className="mt-3 h-[44] items-center justify-center bg-[--color-background-primary100] px-[16px] py-[8px] rounded-[6] flex "
                >
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle] text-[14px] font-[500]"
                    >
                        {t('swaptrade_modal_dialog_option_market')}
                    </AppText>
                </View>
            )}
        </>
    )
})
// 交易信息组件
const TradeInfo = React.memo(({ openingPrice, liquidationPrice, marginValue, t }) => (
    <View className="py-4">
        <View className="flex-row items-center justify-between">
            <AppText
                fontFamily="medium"
                className="text-[--color-text-subtle] font-[400]"
                style={proportStyles.fs12}
            >
                {t('stonks_opening_prices')}
            </AppText>
            <AppText
                fontFamily="medium"
                useFontForAllLanguages
                className="text-[--color-text] font-[600]"
                style={proportStyles.fs12}
            >
                {(openingPrice || '--') + ' USDT'}
            </AppText>
        </View>
        <View className="flex-row items-center justify-between py-3">
            <AppText
                fontFamily="medium"
                className="text-[--color-text-subtle] font-[400]"
                style={proportStyles.fs12}
            >
                {t('stonks_liquidation_price')}
            </AppText>
            <AppText
                fontFamily="medium"
                useFontForAllLanguages
                className="text-[--color-text] font-[600]"
                style={proportStyles.fs12}
            >
                {truncateDecimals(Number(liquidationPrice), 2) + ' USDT'}
            </AppText>
        </View>
        <View className="flex-row items-center justify-between">
            <AppText
                fontFamily="medium"
                className="text-[--color-text-subtle] font-[400]"
                style={proportStyles.fs12}
            >
                {t('stonks_margin')}
            </AppText>
            <AppText
                fontFamily="medium"
                useFontForAllLanguages
                className="text-[--color-text] font-[600]"
                style={proportStyles.fs12}
            >
                {marginValue + ' USDT'}
            </AppText>
        </View>
    </View>
))
const Order = ({
    // orderType = 'limit',
    orderInputInfo,
    limitOrderChange,
    posListChange,
    changeOrderInputInfo,
}) => {
    const closeThePositionBuyRef = useRef(null)
    const closeThePositionSellRef = useRef(null)
    const orderCurrencyDialogRef = useRef(null)
    const currentContract = useSelector((state) => state.contract.currentContract)
    const contractData = useSelector(selectContractData, shallowEqual)
    const [balance, setBalance] = useState(0) // || 10000 //测试数据
    // const balanceRef = useRef(null)
    const RealTimeDataRef = useRef({})
    const { symbol, price, holdMarginRate, leverage, marginMode } = contractData
    const isFocused = useIsFocused()
    const { requireLogin, isLoggedIn } = useRequireLogin()
    const limitFirstTime = useRef(true)
    const orderType = useSelector((state) => state.contract.contractOrderType)
    // kyc
    // const [statusKYC, setStatusKYC] = useState('home')
    // const [isKyc, setIsKyc] = useState(false)
    const userId = useSelector((state) => state.user.userInfo?.id)
    const [showIdVerification, setShowIdVerification] = useState(false)
    const theme = useSelector((state) => state.user.theme)
    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })
    // console.log('contractData', contractData)
    // 使用 useMemo 优化 options 计算
    const options = useMemo(
        () => [
            { key: 'amount', label: 'USDT' },
            {
                key: 'number',
                label:
                    currentContract?.type === 1
                        ? symbol + '.M'
                        : String(symbol).replace('USDT', ''),
            },
        ],
        [symbol, currentContract?.type],
    )

    const dispatch = useDispatch()
    const { t } = useTranslation()
    const toast = useToast()

    // 使用自定义Hook管理输入状态
    const [userInputInfo, updateInputField, updateMultipleInputFields] = useOrderInput(
        orderInputInfo || {},
    )
    // 不用恢复表单  后续有需求时恢复 记录限价/市价 金额的表单

    // const orderInputInfoRef = useRef(orderInputInfo)
    // orderInputInfoRef.current = orderInputInfo

    // // 切换 limit / market 时从对应 Redux 快照恢复表单
    // useEffect(() => {
    //     const snap = orderInputInfoRef.current || {}
    //     updateMultipleInputFields({
    //         price: snap.price ?? '',
    //         number: snap.number ?? '',
    //         leverage: snap.leverage ?? '',
    //     })
    // }, [orderType, updateMultipleInputFields])

    // // 限价：Redux 在子组件 effect 之后才写入初始价时补一次同步
    // useEffect(() => {
    //     if (orderType !== 'limit') return
    //     const snap = orderInputInfo || {}
    //     if (!snap.price || userInputInfo?.price) return
    //     updateMultipleInputFields({
    //         price: snap.price,
    //         number: snap.number ?? '',
    //         leverage: snap.leverage ?? '',
    //     })
    // }, [orderType, orderInputInfo, userInputInfo?.price, updateMultipleInputFields])

    const [currencyTypeSelect, setCurrencyTypeSelect] = useState(options[0])
    const [scroolValue, setScroolValue] = useState(0)

    const [totalAmount, setTotalAmount] = useState(0)
    const [userSelectMode, setUserSelectMode] = useState('amount')

    // 获取余额
    const getBalance = useCallback((balance) => {
        setBalance(balance)
    }, [])

    useEffect(() => {
        setScroolValue(0) // 重置滑块
        updateInputField('number', '')

        if (orderType === 'limit') {
            limitFirstTime.current = true
        }
    }, [orderType, symbol, updateInputField])

    // 抽离的价格更新函数
    const updatePriceBasedOnOrderType = useCallback(
        (priceData) => {
            const closePrice = priceData.close

            if (orderType === 'market') {
                // 市价单：价格变化时更新
                const oldData = RealTimeDataRef.current
                if (oldData?.close !== closePrice) {
                    updateInputField(
                        'price',
                        formatDecimalInput(closePrice, currentContract?.pricePrecision),
                    )
                }
            }

            if (limitFirstTime.current && orderType === 'limit') {
                // 限价单：仅首次设置一次最新价
                limitFirstTime.current = false
                updateInputField(
                    'price',
                    formatDecimalInput(closePrice || '0', currentContract?.pricePrecision),
                )
            }
        },
        [orderType, updateInputField, currentContract?.pricePrecision],
    )

    useEffect(() => {
        if (!isFocused) return

        const unsubscribe = pubSub.subscribe(
            'RealTimeData',
            (data) => {
                updatePriceBasedOnOrderType(data)
                RealTimeDataRef.current = data
            },
            { immediate: false },
        )

        return () => unsubscribe()
    }, [isFocused, orderType, updateInputField, updatePriceBasedOnOrderType])

    useEffect(() => {
        // 切换币种时将实时数据标记清空 并且更新价格
        RealTimeDataRef.current = {}
        updatePriceBasedOnOrderType({ close: currentContract?.price })
    }, [symbol, currentContract?.price])

    // kyc
    // const checkKycStatus = () => {
    //     return new Promise((resolve, reject) => {
    //         queryKycStatus()
    //             .then((resKYC) => {
    //                 if (resKYC.extra.code == 0) {
    //                     switch (resKYC.data) {
    //                         case 1:
    //                             setStatusKYC('pending')
    //                             setIsKyc(true)
    //                             break
    //                         case 3:
    //                             setStatusKYC('unpass')
    //                             setIsKyc(true)
    //                             break
    //                         case 2:
    //                             setIsKyc(false)
    //                             break
    //                         default:
    //                             setIsKyc(true)
    //                             break
    //                     }
    //                     resolve({ success: true, data: resKYC.data }) // 成功时 resolve
    //                 } else {
    //                     setIsKyc(true)
    //                     resolve({ success: false, error: resKYC.extra }) // 也可以 resolve，但标记为失败
    //                 }
    //             })
    //             .catch((err) => {
    //                 console.log('[ queryKycStatus ] >', err)
    //                 reject(err) // 错误时 reject
    //             })
    //     })
    // }

    // useEffect(() => {
    //     if (isLoggedIn && userId) {
    //         checkKycStatus()
    //     }
    // }, [isLoggedIn, isFocused, userId])

    const handleLeargeChange = useCallback(
        (number) => {
            updateInputField('number', number)
        },
        [updateInputField],
    )

    const handlePriceChange = useCallback(
        (text) => {
            updateInputField('price', formatDecimalInput(text, currentContract?.pricePrecision))
        },
        [updateInputField, currentContract?.pricePrecision],
    )

    // 设置最新价格 --- 限价单
    const setLatestPrice = useCallback(() => {
        const latestPrice = RealTimeDataRef.current?.close ?? currentContract?.price
        updateInputField(
            'price',
            formatDecimalInput(latestPrice || '0', currentContract?.pricePrecision),
        )
    }, [updateInputField, currentContract?.pricePrecision, currentContract?.price])

    // 缓存强平价格计算
    const liquidationPrices = useMemo(() => {
        return calculateLiquidationPricesHelper(
            userInputInfo?.price,
            totalAmount,
            holdMarginRate,
            balance,
            marginMode,
            leverage,
        )
    }, [userInputInfo?.price, totalAmount, holdMarginRate, balance, marginMode, leverage])

    const calculateBuyMode = useMemo(() => {
        return (mode = 'auto', value, isScroolValueChange) => {
            let newTotalAmount, caculateNumber
            const isAmountMode = currencyTypeSelect.key === 'amount'
            // 自动计算 判断当前是用户输入还是滑动
            if (mode === 'auto') {
                newTotalAmount = isScroolValueChange
                    ? truncateDecimals(balance * (scroolValue / 100) * leverage, 2)
                    : truncateDecimals(totalAmount, 2)

                if (!Number(newTotalAmount)) {
                    setTotalAmount(0)
                    setUserSelectMode(isAmountMode ? 'amount' : 'number')
                    handleLeargeChange('')
                    return
                }

                caculateNumber = truncateDecimals(newTotalAmount / (price || 1), 9)
                setTotalAmount(truncateDecimals(newTotalAmount, 2))
            } else {
                // 切换币种 手动输入的时候计算
                newTotalAmount = value
                caculateNumber = value
                isAmountMode
                    ? setTotalAmount(truncateDecimals(newTotalAmount, 2))
                    : setTotalAmount(truncateDecimals(newTotalAmount * (price || 1), 2))
            }

            setUserSelectMode(isAmountMode ? 'amount' : 'number')
            handleLeargeChange(isAmountMode ? newTotalAmount : caculateNumber)
        }
    }, [
        currencyTypeSelect.key,
        balance,
        scroolValue,
        leverage,
        totalAmount,
        price,
        handleLeargeChange,
    ])

    // 其他缓存函数
    const verifyFunc = useCallback(() => {
        // 在此之前  先进性kyc检查认证
        // if (isKyc) {
        //     checkKycStatus().then((resKYC) => {
        //         if (resKYC.success) {
        //             if (resKYC.data == 1) {
        //                 setStatusKYC('pending')
        //             }
        //             if (resKYC.data == 3) {
        //                 setStatusKYC('unpass')
        //             }
        //             setShowIdVerification(true)
        //         } else {
        //             setShowIdVerification(true)
        //         }
        //     })
        //     return false
        // }
        // 两秒内只能点击一次
        // const now = Date.now()
        // if (now - handleBtnClickRef.current < 2000) return
        // handleBtnClickRef.current = now

        const priceValue = Number(userInputInfo?.price)
        const number = Number(userInputInfo?.number)

        if (!priceValue || priceValue <= 0) {
            if (orderType === 'limit') {
                toast.show({
                    message: t('contract_valid_price'),
                    type: 'warning',
                    // position: 'top',
                    // offset: -80,
                })
                return false
            }
        }

        if (!number || number <= 0) {
            toast.show({
                message: t('contract_valid_amount'),
                type: 'warning',
                // position: 'top',
                // offset: -80,
            })
            return false
        }
        return true
    }, [userInputInfo?.price, userInputInfo?.number, orderType, toast]) // isKyc

    const validatePayment = useCallback(
        (mode) => {
            if (!isLoggedIn) return false
            if (mode === 'amount') {
                return (
                    calculateActualMargin(Number(userInputInfo.number), Number(leverage) || 1)
                        .originalBalance > Number(balance)
                )
            }
            if (mode === 'number') {
                return (
                    (Number(userInputInfo.number) * Number(userInputInfo.price)) /
                        Number(leverage) >
                    Number(balance)
                )
            }
        },
        [isLoggedIn, userInputInfo.number, userInputInfo.price, leverage, balance],
    )

    const resetSliderAndInput = useCallback(() => {
        setScroolValue(0)
        setTotalAmount(0)
        updateMultipleInputFields({
            number: '',
        })
        changeOrderInputInfo?.({
            ...userInputInfo,
            number: '',
        })
        updateInputField('number', '')
    }, [updateInputField])

    const handleBuyClick = useCallback(() => {
        requireLogin(() => {
            verifyFunc() &&
                closeThePositionBuyRef.current?.open(
                    userSelectMode,
                    totalAmount,
                    resetSliderAndInput,
                    limitOrderChange,
                    posListChange,
                )
        })
    }, [
        verifyFunc,
        closeThePositionBuyRef,
        userSelectMode,
        totalAmount,
        resetSliderAndInput,
        limitOrderChange,
        posListChange,
    ])

    const handleSellClick = useCallback(() => {
        requireLogin(() => {
            verifyFunc() &&
                closeThePositionSellRef.current?.open(
                    userSelectMode,
                    totalAmount,
                    resetSliderAndInput,
                    limitOrderChange,
                    posListChange,
                )
        })
    }, [
        verifyFunc,
        closeThePositionSellRef,
        userSelectMode,
        totalAmount,
        resetSliderAndInput,
        limitOrderChange,
        posListChange,
    ])

    //用户手动输入金额或数量
    const handleInputChange = useCallback(
        (text) => {
            const num = formatDecimalInput(text, 9)

            calculateBuyMode('manual', num, false)
        },
        [calculateBuyMode],
    )

    const handleCurrencySelect = useCallback((option) => {
        setCurrencyTypeSelect(option)
    }, [])

    const openCurrencyTypeSelector = useCallback(() => {
        orderCurrencyDialogRef?.current?.open({
            options,
            selectedKey: currencyTypeSelect?.key,
            onSelect: handleCurrencySelect,
        })
    }, [orderCurrencyDialogRef, options, currencyTypeSelect?.key, handleCurrencySelect])

    // 缓存计算结果
    const marginValue = useMemo(() => {
        return userInputInfo?.number
            ? truncateDecimals(
                  calculateActualMargin(Number(totalAmount || 0), Number(leverage || 1))
                      .actualMargin,
                  2,
              )
            : '--'
    }, [userInputInfo?.number, totalAmount, leverage])

    // 优化后的 useEffect
    useEffect(() => {
        setCurrencyTypeSelect(options[0])
    }, [options])

    //回传父组件
    useEffect(() => {
        changeOrderInputInfo?.(userInputInfo)
    }, [userInputInfo, changeOrderInputInfo])

    // useEffect(() => {
    //     dispatch(setContractOrderType(orderType))

    // }, [dispatch, orderType])

    useEffect(() => {
        updateMultipleInputFields({
            longPrice: liquidationPrices.longPrice,
            shortPrice: liquidationPrices.shortPrice,
        })
    }, [liquidationPrices, updateMultipleInputFields])

    // 杠杆 余额 币种变化时 - 进行计算
    useEffect(() => {
        calculateBuyMode('auto', 0, false)
    }, [leverage, balance, currencyTypeSelect?.key])

    //滑动滑块进行计算 - 进行计算
    useEffect(() => {
        calculateBuyMode('auto', 0, true)
    }, [scroolValue])

    return (
        <>
            <PriceInput
                orderType={orderType}
                price={userInputInfo.price}
                onPriceChange={handlePriceChange}
                onSetLatestPrice={setLatestPrice}
                t={t}
            />

            <HStack className="justify-between pt-5 pb-3">
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text-subtle] text-[12px]"
                    useFontForAllLanguages
                >
                    {currencyTypeSelect.key === 'amount'
                        ? t('swaptrade_input_placeholder_label_total')
                        : t('swaptrade_input_placeholder_label_amount')}{' '}
                    {`(${currencyTypeSelect?.label})`}
                </AppText>
                <BalanceDisplay isFocused={isFocused} onChangeBalance={getBalance} />
            </HStack>

            <VStack>
                <View className="bg-[--color-background-primary100] flex-col  py-[12px] px-[16px] rounded-[6]">
                    <View className="flex-row items-center justify-between ">
                        <Input
                            variant="outline"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            className="w-full border-0 ml-[-10px] h-[25px] flex-1"
                        >
                            <InputField
                                placeholder={t('swaptrade_input_placeholder_label_amount')}
                                keyboardType="numeric"
                                style={[inputFontStyle]}
                                value={userInputInfo.number ?? ''}
                                placeholderTextColor="#afafaf"
                                onChangeText={handleInputChange}
                                className="text-[--color-text] text-[14px] font-[500]"
                            />
                        </Input>
                        <Pressable
                            activeOpacity={0.8}
                            onPress={openCurrencyTypeSelector}
                            className="flex-row gap-[4px] items-center"
                        >
                            <AppText
                                fontFamily="medium"
                                // useFontForAllLanguages
                                className="text-[--color-text] text-[14px] font-[500]"
                            >
                                {currencyTypeSelect?.label}
                            </AppText>
                            <Icon size={scale(16)} color="--color-text" icon="&#xe638;" />
                        </Pressable>
                    </View>
                    <AppText
                        fontFamily="medium"
                        useFontForAllLanguages
                        className="text-[--color-text-subtle] text-[12px] font-[400]"
                        style={[!totalAmount && { height: 0, paddingVertical: 0 }]}
                    >
                        {totalAmount ? `$${totalAmount}` : null}
                    </AppText>
                </View>
            </VStack>

            <View className="w-full  pt-2">
                <StepSelector
                    steps={ORDER_MARGIN_PERCENT_STEPS}
                    value={scroolValue}
                    onValueChange={setScroolValue}
                    customSymbol="%"
                />
            </View>

            <View className="py-3">
                <Button
                    title={
                        isLoggedIn
                            ? validatePayment(currencyTypeSelect.key)
                                ? 'USDT' + t('stonks_insufficient_balance')
                                : t('stonks_buy_long')
                            : `${t('commonall_modal_btn_log_in')}/${t('commonall_modal_btn_sign_in')}`
                    }
                    style={{ backgroundColor: theme === 'dark' ? '#00C805' : '#00C805' }}
                    isRounded
                    isDisabled={validatePayment(currencyTypeSelect.key)}
                    fontColor="--bg-color"
                    onPress={handleBuyClick}
                />

                <TradeInfo
                    openingPrice={userInputInfo?.price}
                    liquidationPrice={userInputInfo?.longPrice}
                    marginValue={marginValue}
                    t={t}
                />

                <Button
                    title={
                        isLoggedIn
                            ? validatePayment(currencyTypeSelect.key)
                                ? 'USDT' + t('stonks_insufficient_balance')
                                : t('stonks_sell_short')
                            : `${t('commonall_modal_btn_log_in')}/${t('commonall_modal_btn_sign_in')}`
                    }
                    style={{ backgroundColor: theme === 'dark' ? '#FF5000' : '#FF5000' }}
                    isRounded
                    isDisabled={validatePayment(currencyTypeSelect.key)}
                    fontColor="--bg-color"
                    onPress={handleSellClick}
                />

                <TradeInfo
                    openingPrice={userInputInfo?.price}
                    liquidationPrice={userInputInfo?.shortPrice}
                    marginValue={marginValue}
                    t={t}
                />

                {/* <AppText fontFamily="medium" className="text-[--color-text-subtle-weak] text-[10px] font-[400]">
                    {t('stonks_current_market_conditions')}
                </AppText> */}
            </View>
            {/* <Actionsheet
                isOpen={showIdVerification}
                snapPoints={[80]}
                onClose={() => setShowIdVerification(false)}
            >
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="items-center justify-between w-full">
                            {statusKYC == 'home' ? (
                                <AppText fontFamily="medium" className="text-[16px] font-[500]">
                                    {t('stonks_identity_verification')}
                                </AppText>
                            ) : (
                                statusKYC !== 'pending' && (
                                    <TouchableOpacity onPress={() => setStatusKYC('home')}>
                                        <Icon
                                            size={scale(24)}
                                            className=" text-[--color-text]"
                                            icon="&#xe623;"
                                        />
                                    </TouchableOpacity>
                                )
                            )}
                            <TouchableOpacity onPress={() => setShowIdVerification(false)}>
                                <Icon
                                    size={scale(20)}
                                    className=" text-[--color-text]"
                                    icon="&#xe63e;"
                                />
                            </TouchableOpacity>
                        </HStack>
                        <Separator />
                        <IdVerificationModal
                            statusKYC={statusKYC}
                            setType={setStatusKYC}
                            close={() => setShowIdVerification(false)}
                        />
                    </View>
                </ActionsheetContent>
            </Actionsheet> */}
            <ContractPositionBuyDialog ref={closeThePositionBuyRef} />
            <ContractPositionSellDialog ref={closeThePositionSellRef} />
            <ContractOrderCurrencyDialog ref={orderCurrencyDialogRef} />
        </>
    )
}

export default React.memo(Order)
