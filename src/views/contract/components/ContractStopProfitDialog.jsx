import React, {
    forwardRef,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    useImperativeHandle,
} from 'react'
import AppText, { useAppFontStyle } from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { View } from 'react-native'
import { Input, InputField } from '@/components/ui'
import { useTranslation } from 'react-i18next'
import { truncateDecimals } from '@/utils/utils.js'
import { useToast } from '@/hooks/useToast.jsx'
import { stockContractPositionProfitLoss } from '@/api/contract.js'
import { useSelector } from 'react-redux'
import { pubSub } from '@/views/contract/utils/pubsub'
import { proportStyles } from '@/styles/proportStyles'

// 常量定义
const POSITION_TYPE = {
    LONG: 1,
    SHORT: 2,
}

const TOAST_CONFIG = {
    duration: 2000,
    position: 'top',
    offset: -80,
}

const limitInputDecimals = (str, maxDecimals) => {
    if (!str || !str.includes('.')) return str
    const [intPart, frac = ''] = str.split('.')
    if (maxDecimals <= 0) return intPart
    return `${intPart}.${frac.slice(0, maxDecimals)}`
}

const ContractStopProfitDialog = forwardRef((props, ref) => {
    // const computedPositions = useSelector(
    //     (state) => state.contract.contractPublicInfo?.computedPositions || [],
    // )

    // 状态管理
    const [positionId, setPositionId] = useState(null)
    const [currentPosition, setCurrentPosition] = useState({})
    const [stopProfitNumber, setStopProfitNumber] = useState('')
    const [stopLossNumber, setStopLossNumber] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const subscribedRef = useRef(null)
    const [profitPL, setStopProfitPL] = useState('')
    const [lossPL, setStopLossPL] = useState('')

    // 输入模式 价格 price/ 盈亏 pl
    const [profitInputMode, setProfitInputMode] = useState('price')
    const [lossInputMode, setLossInputMode] = useState('price')

    const bottomSheetRef = useRef(null)
    const { t } = useTranslation()
    const toast = useToast()

    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })
    // const currentPositionData = useMemo(() => {
    //     if (!positionId || !computedPositions.length) return currentPosition

    //     const positionData = computedPositions.find((pos) => pos.id === positionId)
    //     return positionData
    //         ? { ...currentPosition, markPrice: positionData.markPrice }
    //         : currentPosition
    // }, [positionId, computedPositions, currentPosition])

    // useEffect(() => {
    //     if (positionId && currentPositionData !== currentPosition) {
    //         setCurrentPosition(currentPositionData)
    //     }
    // }, [currentPositionData])

    // 计算盈亏的通用函数
    const calculateProfitLoss = useCallback((price, position) => {
        const { avgPrice, nowVolTotal, longFlag, pricePrecision = 2 } = position

        if (!price || !avgPrice || !nowVolTotal) return '--'

        const numPrice = parseFloat(price)
        const numAvgPrice = parseFloat(avgPrice)
        const numVolTotal = parseFloat(nowVolTotal)

        if (isNaN(numPrice) || isNaN(numAvgPrice) || isNaN(numVolTotal)) return '--'

        const priceDiff = (numPrice - numAvgPrice) * (longFlag === POSITION_TYPE.LONG ? 1 : -1)
        const profitLoss = priceDiff * numVolTotal

        return truncateDecimals(profitLoss, pricePrecision)
    }, [])

    // 根据盈亏反推价格的函数
    const calculatePriceFromPL = useCallback((pl, position) => {
        const { avgPrice, nowVolTotal, longFlag, pricePrecision = 2 } = position

        if (!pl || !avgPrice || !nowVolTotal) return ''

        const numPL = parseFloat(pl)
        const numAvgPrice = parseFloat(avgPrice)
        const numVolTotal = parseFloat(nowVolTotal)

        if (isNaN(numPL) || isNaN(numAvgPrice) || isNaN(numVolTotal) || numVolTotal === 0) return ''

        // 公式：PL = (price - avgPrice) * volume * direction
        // 反推：price = avgPrice + (PL / volume) * direction
        const direction = longFlag === POSITION_TYPE.LONG ? 1 : -1
        const price = numAvgPrice + (numPL / numVolTotal) * direction

        return truncateDecimals(price, pricePrecision)
    }, [])

    // 止盈计算 - 根据输入模式决定显示什么
    const stopProfitPL = useMemo(() => {
        if (profitInputMode === 'price') {
            return calculateProfitLoss(stopProfitNumber, currentPosition)
        }
        return profitPL
    }, [profitInputMode, stopProfitNumber, profitPL, calculateProfitLoss, currentPosition])

    // 止损计算
    const stopLossPL = useMemo(() => {
        if (lossInputMode === 'price') {
            return calculateProfitLoss(stopLossNumber, currentPosition)
        }
        return lossPL
    }, [lossInputMode, stopLossNumber, lossPL, calculateProfitLoss, currentPosition])

    // 价格验证函数 v1
    // const validatePrice = useCallback((price, priceType, position) => {
    //     const { avgPrice, longFlag } = position
    //     console.log('[ validatePrice ] >', price, priceType, position)
    //     const numPrice = parseFloat(price)
    //     const openPrice = parseFloat(avgPrice)

    //     if (isNaN(numPrice) || isNaN(openPrice)) return null

    //     const isLong = longFlag === POSITION_TYPE.LONG
    //     const isStopProfit = priceType === 'stopProfit'

    //     let isValid = true
    //     let message = ''

    //     if (isStopProfit) {
    //         // 止盈价格验证
    //         if (isLong && numPrice <= openPrice) {
    //             isValid = false
    //             message = t('stonks_higher_current_market_price')
    //         } else if (!isLong && numPrice >= openPrice) {
    //             isValid = false
    //             message = t('stonks_lower_current_market_price')
    //         }
    //     } else {
    //         // 止损价格验证
    //         if (isLong && numPrice >= openPrice) {
    //             isValid = false
    //             message = t('stonks_stoploss_long_position')
    //         } else if (!isLong && numPrice <= openPrice) {
    //             isValid = false
    //             message = t('stonks_stoploss_short_position')
    //         }
    //     }

    //     return { isValid, message }
    // }, [])

    // 价格验证函数 v2
    const validatePrice = useCallback((price, priceType, position) => {
        const { markPrice, longFlag } = position // 用 markPrice
        console.log('[ validatePrice ] >', price, priceType, position)

        const numPrice = parseFloat(price)
        const currentPrice = parseFloat(markPrice) // 基准改为当前价

        if (isNaN(numPrice) || isNaN(currentPrice)) return null

        const isLong = longFlag === POSITION_TYPE.LONG
        const isStopProfit = priceType === 'stopProfit'

        let isValid = true
        let message = ''

        if (isStopProfit) {
            if (isLong && numPrice <= currentPrice) {
                isValid = false
                message = t('stonks_higher_current_market_price')
            } else if (!isLong && numPrice >= currentPrice) {
                isValid = false
                message = t('stonks_lower_current_market_price')
            }
        } else {
            if (isLong && numPrice >= currentPrice) {
                isValid = false
                message = t('stonks_stoploss_long_position')
            } else if (!isLong && numPrice <= currentPrice) {
                isValid = false
                message = t('stonks_stoploss_short_position')
            }
        }

        return { isValid, message }
    }, [])

    const showErrorToast = useCallback(
        (message) => {
            toast.show({
                message,
                type: 'warning',
                // ...TOAST_CONFIG,
            })
        },
        [toast],
    )

    const showSuccessToast = useCallback(
        (message) => {
            toast.show({
                message,
                type: 'success',
                // ...TOAST_CONFIG,
            })
        },
        [toast],
    )

    const handleConfirm = useCallback(async () => {
        if (isLoading) return

        // 验证止盈价格
        if (stopProfitNumber) {
            const validation = validatePrice(stopProfitNumber, 'stopProfit', currentPosition)
            if (validation && !validation.isValid) {
                showErrorToast(validation.message)
                return
            }
        }

        // 验证止损价格
        if (stopLossNumber) {
            const validation = validatePrice(stopLossNumber, 'stopLoss', currentPosition)
            if (validation && !validation.isValid) {
                showErrorToast(validation.message)
                return
            }
        }

        try {
            setIsLoading(true)
            await setStopProfit(stopProfitNumber, stopLossNumber)
        } catch (error) {
            console.error('设置止盈止损失败:', error)
            showErrorToast(t('stonks_set_failed_retry'))
        } finally {
            setIsLoading(false)
        }
    }, [
        stopProfitNumber,
        stopLossNumber,
        currentPosition,
        isLoading,
        validatePrice,
        showErrorToast,
    ])

    // 设置止盈止损
    const setStopProfit = useCallback(
        async (tpPrice, slPrice) => {
            const params = { posId: currentPosition.id }

            if (tpPrice) params.stopProfitPrice = tpPrice
            if (slPrice) params.stopLossPrice = slPrice

            const response = await stockContractPositionProfitLoss(params)

            if (response?.extra?.code !== 0) {
                showErrorToast(response?.extra?.msg || t('stonks_set_failed'))
                return response
            }

            showSuccessToast(t('stonks_set_tp_sl_success'))
            currentPosition.stopProfitOnChange() // 更新止盈止损
            bottomSheetRef.current?.close()

            return response
        },
        [currentPosition.id, showSuccessToast, showErrorToast],
    )

    // 组件卸载时清理订阅
    useEffect(() => {
        return () => {
            subscribedRef.current?.()
            subscribedRef.current = null
        }
    }, [])

    const handleBottomChanges = useCallback(
        (visible) => {
            if (visible) {
                setStopProfitNumber(
                    currentPosition.profitPrice && Number(currentPosition.profitPrice) !== 0
                        ? currentPosition.profitPrice.toString()
                        : '',
                )
                setStopLossNumber(
                    currentPosition.lossPrice && Number(currentPosition.lossPrice) !== 0
                        ? currentPosition.lossPrice.toString()
                        : '',
                )
            } else {
                setStopProfitNumber('')
                setStopLossNumber('')
                setStopProfitPL('')
                setStopLossPL('')
                setProfitInputMode('price')
                setLossInputMode('price')
                setIsLoading(false)
                subscribedRef.current?.() // 取消订阅
                subscribedRef.current = null
            }
        },
        [currentPosition.profitPrice, currentPosition.lossPrice],
    )

    // 输入验证
    const validateInput = useCallback((text) => {
        // 允许数字、小数点和负号，但负号只能在开头
        let result = text.replace(/[^0-9.-]/g, '')
        // 确保负号只在开头
        if (result.indexOf('-') > 0) {
            result = result.replace(/-/g, '')
        }
        // 确保只有一个小数点
        result = result.replace(/(\..*?)\./g, '$1')
        return result
    }, [])

    // 止盈输入处理
    const handleStopProfitChange = useCallback(
        (text) => {
            const precision = currentPosition.pricePrecision ?? 2
            const validatedText = limitInputDecimals(validateInput(text), precision)
            setProfitInputMode('price')
            setStopProfitNumber(validatedText)
        },
        [validateInput, currentPosition.pricePrecision],
    )

    // 止盈盈亏输入处理
    const handleStopProfitPLChange = useCallback(
        (text) => {
            const validatedText = validateInput(text)
            setProfitInputMode('pl')
            setStopProfitPL(validatedText)
            // 根据盈亏反推价格
            if (validatedText) {
                const calculatedPrice = calculatePriceFromPL(validatedText, currentPosition)
                setStopProfitNumber(calculatedPrice)
            } else {
                setStopProfitNumber('')
            }
        },
        [validateInput, calculatePriceFromPL, currentPosition],
    )

    // 止损输入处理
    const handleStopLossChange = useCallback(
        (text) => {
            const precision = currentPosition.pricePrecision ?? 2
            const validatedText = limitInputDecimals(validateInput(text), precision)
            setLossInputMode('price')
            setStopLossNumber(validatedText)
        },
        [validateInput, currentPosition.pricePrecision],
    )

    // 止损盈亏输入处理
    const handleStopLossPLChange = useCallback(
        (text) => {
            const validatedText = validateInput(text)
            setLossInputMode('pl') // 切换到盈亏输入模式
            setStopLossPL(validatedText)
            // 根据盈亏反推价格
            if (validatedText) {
                const calculatedPrice = calculatePriceFromPL(validatedText, currentPosition)
                setStopLossNumber(calculatedPrice)
            } else {
                setStopLossNumber('')
            }
        },
        [validateInput, calculatePriceFromPL, currentPosition],
    )

    const canSubmit = useMemo(() => {
        return (stopProfitNumber || stopLossNumber) && !isLoading
    }, [stopProfitNumber, stopLossNumber, isLoading])

    // 获取盈亏颜色
    const getProfitLossColor = useCallback((value) => {
        if (value === '--' || value === '') return '--color-text-subtle'
        return parseFloat(value) > 0 ? '--color-text-up' : '--color-text-down'
    }, [])

    useImperativeHandle(
        ref,
        () => ({
            open: (data, stopProfitOnChange) => {
                setPositionId(data.id)
                setCurrentPosition({ ...data, stopProfitOnChange: stopProfitOnChange })

                // 先取消上一次订阅，避免重复订阅叠加
                subscribedRef.current?.()
                const unsubscribe = pubSub.subscribe('RealTimeData', (realTimeData) => {
                    const nextMark = realTimeData?.mark_prices?.[data.symbol]
                    if (nextMark == null || nextMark === '') return

                    setCurrentPosition({
                        ...data,
                        stopProfitOnChange,
                        markPrice: nextMark,
                    })
                })
                subscribedRef.current = unsubscribe
                bottomSheetRef.current?.open()
            },
        }),
        [],
    )

    return (
        <BottomCard ref={bottomSheetRef} handleChanges={handleBottomChanges}>
            <View>
                <View style={proportStyles.pb20}>
                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs16}
                        >
                            {t('trade_stop_order_chart_tp_sl_quick_add_tp') +
                                t('trade_stop_order_chart_tp_sl_quick_add_sl')}
                        </AppText>
                    </View>
                </View>

                <View
                    className="flex-row items-center"
                    style={[proportStyles.pb20, proportStyles.gap8]}
                >
                    <View
                        className={`bg-[${
                            currentPosition.longFlag === POSITION_TYPE.LONG
                                ? '--color-text-up'
                                : '--color-text-down'
                        }]`}
                        style={[
                            proportStyles.pb2,
                            proportStyles.pt1,
                            proportStyles.ph4,
                            proportStyles.br4,
                        ]}
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[#fff] text-center font-[600]"
                            style={proportStyles.fs12}
                        >
                            {currentPosition.longFlag === POSITION_TYPE.LONG
                                ? t('stonks_open_long')
                                : t('stonks_open_short')}
                        </AppText>
                    </View>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] font-[500]"
                        style={[proportStyles.fs14, proportStyles.lh20]}
                    >
                        {currentPosition.coType == 1
                            ? currentPosition?.symbol + 'USDT'
                            : currentPosition?.symbol}
                    </AppText>
                    <View
                        style={[proportStyles.pv2, proportStyles.ph6, proportStyles.br4]}
                        className="bg-[--color-bg-perpetual-t16]"
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-perpetual] text-center font-[400]"
                            style={proportStyles.fs12}
                        >
                            {t('trade_pricelist_subtab_perpetual')}
                        </AppText>
                    </View>
                    <View
                        style={[proportStyles.ph6, proportStyles.pv2, proportStyles.br4]}
                        className={`${currentPosition.longFlag === POSITION_TYPE.LONG ? 'bg-[--color-bg-green-t12]' : 'bg-[--color-bg-orange-t12]'}`}
                    >
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize12}
                            useFontForAllLanguages
                            className={`text-[${currentPosition.longFlag === POSITION_TYPE.LONG ? '--color-text-up' : '--color-text-down'}] font-[500]`}
                        >
                            {currentPosition.marginMode === 1
                                ? t('trade_charts_subtitle_riskreward_crossposition')
                                : t('trade_charts_subtitle_riskreward_isoposition')}
                            {currentPosition.leverage + 'X'}
                        </AppText>
                    </View>
                    {/* <AppText fontFamily="medium"
                        className={`text-[${
                            currentPosition.longFlag === POSITION_TYPE.LONG
                                ? '--color-text-up'
                                : '--color-text-down'
                        }] font-[500]`}
                        style={[proportStyles.fs14, proportStyles.lh20]}
                    >
                        {currentPosition.marginMode === 1
                            ? t('trade_charts_subtitle_riskreward_crossposition')
                            : t('trade_charts_subtitle_riskreward_isoposition')}
                        {currentPosition.leverage}X
                    </AppText> */}
                </View>

                {/* 价格信息 */}
                <View
                    className="flex-col border-b border-[--color-background-primary100]"
                    style={[proportStyles.gap8, proportStyles.pb20]}
                >
                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs14}
                        >
                            {`${t('stonks_opening_prices')} (USDT)`}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs14}
                            useFontForAllLanguages
                        >
                            {truncateDecimals(
                                currentPosition.avgPrice,
                                currentPosition?.pricePrecision ?? 2,
                            )}
                        </AppText>
                    </View>
                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs14}
                        >
                            {`${t('swaptrade_modal_dialog_option_market')} (USDT)`}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs14}
                            useFontForAllLanguages
                        >
                            {truncateDecimals(
                                currentPosition.markPrice,
                                currentPosition?.pricePrecision ?? 2,
                            )}
                        </AppText>
                    </View>
                </View>

                {/* 止盈设置 */}
                <View style={proportStyles.mt20}>
                    <View className="flex-row" style={proportStyles.gap8}>
                        <View
                            className="bg-[--color-background-primary50] flex-row items-center justify-between flex-1"
                            style={[proportStyles.p12, proportStyles.br5]}
                        >
                            <Input
                                variant="outline"
                                isInvalid={false}
                                isReadOnly={false}
                                className="w-full border-0 h-[20px] ml-[-8px] flex-1"
                            >
                                <InputField
                                    placeholder={`${t('trade_stop_order_chart_tp_sl_quick_add_tp')} ${t('ok_component_okline_onchart_tooltip_trigger_price')}`}
                                    keyboardType="decimal-pad"
                                    maxLength={15}
                                    style={[inputFontStyle]}
                                    value={stopProfitNumber}
                                    placeholderTextColor="#afafaf"
                                    onChangeText={handleStopProfitChange}
                                    className="text-[--color-text]"
                                />
                            </Input>
                        </View>

                        <View
                            className="bg-[--color-background-primary50] flex-row items-center justify-between flex-1"
                            style={[proportStyles.p12, proportStyles.br5]}
                        >
                            <Input
                                variant="outline"
                                isInvalid={false}
                                isReadOnly={false}
                                className="w-full border-0 h-[20px] ml-[-8px] flex-1"
                            >
                                <InputField
                                    placeholder={t('stonks_profit_loss')}
                                    keyboardType="decimal-pad"
                                    maxLength={15}
                                    style={[inputFontStyle]}
                                    value={
                                        profitInputMode === 'pl'
                                            ? profitPL
                                            : Number.isNaN(Number(stopProfitPL))
                                              ? ''
                                              : stopProfitPL
                                    }
                                    placeholderTextColor="#afafaf"
                                    onChangeText={handleStopProfitPLChange}
                                    className="text-[--color-text]"
                                />
                            </Input>
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[500]"
                                style={proportStyles.fs14}
                            >
                                USDT
                            </AppText>
                        </View>
                    </View>

                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle] font-[400]"
                        style={[proportStyles.fs12, proportStyles.mt8]}
                    >
                        {t('stonks_price_reaches')}
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            className={stopProfitNumber ? 'text-[--color-text] font-[500]' : ''}
                            style={proportStyles.fs12}
                        >
                            {` ${stopProfitNumber || '--'}`}
                        </AppText>
                        {t('stonks_take_profit_text')}
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            className={`text-[${getProfitLossColor(stopProfitPL)}] font-[500]`}
                            style={proportStyles.fs12}
                        >
                            {stopProfitPL} USDT
                        </AppText>
                    </AppText>
                </View>

                {/* 止损设置 */}
                <View style={[proportStyles.mt20, proportStyles.pb20]}>
                    <View className="flex-row" style={proportStyles.gap8}>
                        <View
                            className="bg-[--color-background-primary50] flex-row items-center justify-between flex-1"
                            style={[proportStyles.p12, proportStyles.br5]}
                        >
                            <Input
                                variant="outline"
                                isInvalid={false}
                                isReadOnly={false}
                                className="w-full border-0 h-[20px] ml-[-8px] flex-1"
                            >
                                <InputField
                                    placeholder={`${t('trade_stop_order_chart_tp_sl_quick_add_sl')} ${t('ok_component_okline_onchart_tooltip_trigger_price')}`}
                                    keyboardType="decimal-pad"
                                    maxLength={15}
                                    style={[inputFontStyle]}
                                    value={stopLossNumber}
                                    placeholderTextColor="#afafaf"
                                    onChangeText={handleStopLossChange}
                                    className="text-[--color-text]"
                                />
                            </Input>
                        </View>

                        <View
                            className="bg-[--color-background-primary50] flex-row items-center justify-between flex-1"
                            style={[proportStyles.p12, proportStyles.br5]}
                        >
                            <Input
                                variant="outline"
                                isInvalid={false}
                                isReadOnly={false}
                                className="w-full border-0 h-[20px] ml-[-8px] flex-1"
                            >
                                <InputField
                                    placeholder={t('stonks_profit_loss')}
                                    keyboardType="decimal-pad"
                                    maxLength={15}
                                    style={[inputFontStyle]}
                                    value={
                                        lossInputMode === 'pl'
                                            ? lossPL
                                            : Number.isNaN(Number(stopLossPL))
                                              ? ''
                                              : stopLossPL
                                    }
                                    placeholderTextColor="#afafaf"
                                    onChangeText={handleStopLossPLChange}
                                    className="text-[--color-text]"
                                />
                            </Input>
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[500]"
                                style={proportStyles.fs14}
                            >
                                USDT
                            </AppText>
                        </View>
                    </View>

                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle] font-[400]"
                        style={[proportStyles.fs12, proportStyles.mt8]}
                    >
                        {t('stonks_price_reaches')}
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            className={stopLossNumber ? 'text-[--color-text] font-[500]' : ''}
                            style={proportStyles.fs12}
                        >
                            {` ${stopLossNumber || '--'}`}
                        </AppText>
                        {t('stonks_stop_loss_text')}
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            className={`text-[${getProfitLossColor(stopLossPL)}] font-[500]`}
                            style={proportStyles.fs12}
                        >
                            {stopLossPL} USDT
                        </AppText>
                    </AppText>
                </View>

                {/* 确认按钮 */}
                <View
                    className="border-t border-[--color-background-primary100]"
                    style={proportStyles.pt20}
                >
                    <Button
                        title={
                            isLoading
                                ? t('stonks_setting_loading')
                                : t('commonall_filter_btn_apply')
                        }
                        type={canSubmit ? 'black' : 'disable'}
                        isDisabled={!canSubmit}
                        isRounded
                        fontColor={'#000000'}
                        style={
                            canSubmit
                                ? {
                                      backgroundColor: '#BCFF2F',
                                  }
                                : undefined
                        }
                        onPress={handleConfirm}
                    />
                </View>
            </View>
        </BottomCard>
    )
})

ContractStopProfitDialog.displayName = 'ContractStopProfitDialog'

export default ContractStopProfitDialog
