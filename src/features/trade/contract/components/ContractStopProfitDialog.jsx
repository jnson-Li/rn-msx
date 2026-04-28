import React, {
    forwardRef,
    useCallback,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
} from 'react'
import { Keyboard, StyleSheet, TouchableWithoutFeedback, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppText, { useAppFontStyle } from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { Input, InputField } from '@/components/ui'
import { useToast } from '@/hooks/useToast.jsx'
import { stockContractPositionProfitLoss } from '@/api/contract'
import { truncateDecimals } from '@/utils/utils.js'
import { proportStyles } from '@/styles/proportStyles'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'
import { useMarkPrice } from '@/features/trade/contract/utils/markPriceStore'
import TradePerpetualBadge from '@/features/trade/shared/components/TradePerpetualBadge'

const POSITION_TYPE = {
    LONG: 1,
}

const limitInputDecimals = (str, maxDecimals) => {
    if (!str || !str.includes('.')) return str
    const [intPart, frac = ''] = str.split('.')
    if (maxDecimals <= 0) return intPart
    return `${intPart}.${frac.slice(0, maxDecimals)}`
}

function ContractStopProfitDialog(_, ref) {
    const { t } = useTranslation()
    const toast = useToast()
    const bottomSheetRef = useRef(null)
    const [position, setPosition] = useState({})
    const [onSuccess, setOnSuccess] = useState(null)
    const [stopProfitPrice, setStopProfitPrice] = useState('')
    const [stopLossPrice, setStopLossPrice] = useState('')
    const [stopProfitPLInput, setStopProfitPLInput] = useState('')
    const [stopLossPLInput, setStopLossPLInput] = useState('')
    const [profitInputMode, setProfitInputMode] = useState('price')
    const [lossInputMode, setLossInputMode] = useState('price')
    const [loading, setLoading] = useState(false)

    const liveMarkPrice = useMarkPrice(position.symbol)

    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })

    const validateInput = useCallback((text) => {
        let result = text.replace(/[^0-9.-]/g, '')
        if (result.indexOf('-') > 0) {
            result = result.replace(/-/g, '')
        }
        result = result.replace(/(\..*?)\./g, '$1')
        return result
    }, [])

    const calculateProfitLoss = useCallback((price, currentPosition) => {
        const { avgPrice, nowVolTotal, longFlag, pricePrecision = 2 } = currentPosition
        if (!price || !avgPrice || !nowVolTotal) return '--'

        const numPrice = parseFloat(price)
        const numAvgPrice = parseFloat(avgPrice)
        const numVolTotal = parseFloat(nowVolTotal)
        if (isNaN(numPrice) || isNaN(numAvgPrice) || isNaN(numVolTotal)) return '--'

        const direction = longFlag === POSITION_TYPE.LONG ? 1 : -1
        const pl = (numPrice - numAvgPrice) * numVolTotal * direction
        return truncateDecimals(pl, pricePrecision)
    }, [])

    const calculatePriceFromPL = useCallback((pl, currentPosition) => {
        const { avgPrice, nowVolTotal, longFlag, pricePrecision = 2 } = currentPosition
        if (!pl || !avgPrice || !nowVolTotal) return ''

        const numPL = parseFloat(pl)
        const numAvgPrice = parseFloat(avgPrice)
        const numVolTotal = parseFloat(nowVolTotal)
        if (isNaN(numPL) || isNaN(numAvgPrice) || isNaN(numVolTotal) || numVolTotal === 0) return ''

        const direction = longFlag === POSITION_TYPE.LONG ? 1 : -1
        const price = numAvgPrice + (numPL / numVolTotal) * direction
        return truncateDecimals(price, pricePrecision)
    }, [])

    const stopProfitPL = useMemo(() => {
        if (profitInputMode === 'price') {
            return calculateProfitLoss(stopProfitPrice, position)
        }
        return stopProfitPLInput
    }, [calculateProfitLoss, position, profitInputMode, stopProfitPLInput, stopProfitPrice])

    const stopLossPL = useMemo(() => {
        if (lossInputMode === 'price') {
            return calculateProfitLoss(stopLossPrice, position)
        }
        return stopLossPLInput
    }, [calculateProfitLoss, lossInputMode, position, stopLossPLInput, stopLossPrice])

    const getProfitLossColor = useCallback((value) => {
        if (value === '--' || value === '') return '--color-text-subtle'
        return parseFloat(value) > 0 ? '--color-text-up' : '--color-text-down'
    }, [])

    const validatePrice = useCallback(
        (price, priceType, currentPosition) => {
            const { longFlag } = currentPosition
            const numPrice = parseFloat(price)
            const currentPrice = parseFloat(liveMarkPrice ?? currentPosition.markPrice)
            if (isNaN(numPrice) || isNaN(currentPrice)) return null

            const isLong = longFlag === POSITION_TYPE.LONG
            const isStopProfit = priceType === 'stopProfit'
            if (isStopProfit) {
                if (isLong && numPrice <= currentPrice) {
                    return { isValid: false, message: t('stonks_higher_current_market_price') }
                }
                if (!isLong && numPrice >= currentPrice) {
                    return { isValid: false, message: t('stonks_lower_current_market_price') }
                }
            } else {
                if (isLong && numPrice >= currentPrice) {
                    return { isValid: false, message: t('stonks_stoploss_long_position') }
                }
                if (!isLong && numPrice <= currentPrice) {
                    return { isValid: false, message: t('stonks_stoploss_short_position') }
                }
            }
            return { isValid: true, message: '' }
        },
        [liveMarkPrice, t],
    )

    const canSubmit = useMemo(() => {
        return (stopProfitPrice || stopLossPrice) && !loading
    }, [loading, stopLossPrice, stopProfitPrice])

    const showToast = useCallback(
        (message, type = 'warning') => {
            toast.show({ message, type })
        },
        [toast],
    )

    const resetForm = useCallback(() => {
        setStopProfitPrice('')
        setStopLossPrice('')
        setStopProfitPLInput('')
        setStopLossPLInput('')
        setProfitInputMode('price')
        setLossInputMode('price')
        setLoading(false)
    }, [])

    const handleBottomChanges = useCallback(
        (visible) => {
            if (visible) {
                setStopProfitPrice(
                    position.profitPrice && Number(position.profitPrice) !== 0
                        ? String(position.profitPrice)
                        : '',
                )
                setStopLossPrice(
                    position.lossPrice && Number(position.lossPrice) !== 0
                        ? String(position.lossPrice)
                        : '',
                )
                return
            }
            resetForm()
        },
        [position, resetForm],
    )

    const handleStopProfitPriceChange = useCallback(
        (text) => {
            const precision = position.pricePrecision ?? 2
            const validatedText = limitInputDecimals(validateInput(text), precision)
            setProfitInputMode('price')
            setStopProfitPrice(validatedText)
        },
        [position.pricePrecision, validateInput],
    )

    const handleStopLossPriceChange = useCallback(
        (text) => {
            const precision = position.pricePrecision ?? 2
            const validatedText = limitInputDecimals(validateInput(text), precision)
            setLossInputMode('price')
            setStopLossPrice(validatedText)
        },
        [position.pricePrecision, validateInput],
    )

    const handleStopProfitPLChange = useCallback(
        (text) => {
            const validatedText = validateInput(text)
            setProfitInputMode('pl')
            setStopProfitPLInput(validatedText)
            setStopProfitPrice(validatedText ? calculatePriceFromPL(validatedText, position) : '')
        },
        [calculatePriceFromPL, position, validateInput],
    )

    const handleStopLossPLChange = useCallback(
        (text) => {
            const validatedText = validateInput(text)
            setLossInputMode('pl')
            setStopLossPLInput(validatedText)
            setStopLossPrice(validatedText ? calculatePriceFromPL(validatedText, position) : '')
        },
        [calculatePriceFromPL, position, validateInput],
    )

    const handleConfirm = useCallback(async () => {
        if (loading) return

        if (stopProfitPrice) {
            const validation = validatePrice(stopProfitPrice, 'stopProfit', position)
            if (validation && !validation.isValid) {
                showToast(validation.message)
                return
            }
        }

        if (stopLossPrice) {
            const validation = validatePrice(stopLossPrice, 'stopLoss', position)
            if (validation && !validation.isValid) {
                showToast(validation.message)
                return
            }
        }

        try {
            setLoading(true)
            const params = { posId: position.id }
            if (stopProfitPrice) params.stopProfitPrice = stopProfitPrice
            if (stopLossPrice) params.stopLossPrice = stopLossPrice
            const response = await stockContractPositionProfitLoss(params)
            if (response?.extra?.code !== 0) {
                showToast(response?.extra?.msg || t('stonks_set_failed'))
                return
            }

            showToast(t('stonks_set_tp_sl_success'), 'success')
            onSuccess?.()
            bottomSheetRef.current?.close()
        } catch (error) {
            console.error('[ContractStopProfitDialog] submit failed:', error)
            showToast(t('stonks_set_failed_retry'))
        } finally {
            setLoading(false)
        }
    }, [loading, onSuccess, position, showToast, stopLossPrice, stopProfitPrice, t, validatePrice])

    useImperativeHandle(ref, () => ({
        open: (currentPosition, callback) => {
            setPosition(currentPosition || {})
            setOnSuccess(() => callback)
            bottomSheetRef.current?.open()
        },
        close: () => bottomSheetRef.current?.close(),
    }))

    return (
        <BottomCard ref={bottomSheetRef} handleChanges={handleBottomChanges}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <View>
                    <View style={proportStyles.pb22}>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[500]"
                            style={proportStyles.fs18}
                        >
                            {t('trade_stop_order_chart_tp_sl_quick_add_tp') +
                                t('trade_stop_order_chart_tp_sl_quick_add_sl')}
                        </AppText>
                    </View>

                    <View style={styles.cardHeader}>
                        <View style={styles.headerLeft}>
                            <Tag
                                text={
                                    position.longFlag === 1
                                        ? t('contract_position_open_long')
                                        : t('contract_position_open_short')
                                }
                                className={
                                    position.longFlag === 1
                                        ? 'bg-[--color-text-up]'
                                        : 'bg-[--color-text-down]'
                                }
                            />
                            <AppText
                                className="text-[--color-text]"
                                style={proportStyles.fs16}
                                fontFamily="medium"
                            >
                                {position.coType === 1
                                    ? `${position.symbol || ''}USDT`
                                    : position.symbol}
                            </AppText>
                            <TradePerpetualBadge />
                            <Tag
                                text={`${position.marginMode === 1 ? t('trade_charts_subtitle_riskreward_crossposition') : t('trade_charts_subtitle_riskreward_isoposition')}${position.leverage || 1}X`}
                                className={
                                    position.longFlag === 1
                                        ? 'bg-[--color-bg-green-t12]'
                                        : 'bg-[--color-bg-orange-t12]'
                                }
                                textClassName={
                                    position.longFlag === 1
                                        ? 'text-[--color-text-up]'
                                        : 'text-[--color-text-down]'
                                }
                            />
                        </View>
                    </View>

                    <View
                        className="flex-col border-b border-[--color-background-primary100]"
                        style={[proportStyles.gap12, proportStyles.pb20]}
                    >
                        <InfoRow
                            label={`${t('stonks_mark_price')} (USDT)`}
                            value={truncateDecimals(
                                position.avgPrice,
                                position?.pricePrecision ?? 2,
                            )}
                        />
                        <InfoRow
                            label={`${t('swaptrade_modal_dialog_option_market')} (USDT)`}
                            value={truncateDecimals(liveMarkPrice, position?.pricePrecision ?? 2)}
                        />
                        <InfoRow
                            label={`${t('contract_est_liq_price')} (USDT)`}
                            value={truncateDecimals(
                                position.liqPrice,
                                position?.pricePrecision ?? 2,
                            )}
                        />
                    </View>

                    <View style={proportStyles.mt20}>
                        <View
                            className="flex flex-row"
                            style={[proportStyles.gap8, proportStyles.mb12]}
                        >
                            <View style={proportStyles.w4} className="bg-[--color-text-up]"></View>
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[400]"
                                style={proportStyles.fs14}
                            >
                                {t('trade_stop_order_chart_tp_sl_quick_add_tp')}
                            </AppText>
                        </View>
                        <InputPairRow
                            leftPlaceholder={`${t('trade_stop_order_chart_tp_sl_quick_add_tp')} ${t('ok_component_okline_onchart_tooltip_trigger_price')}`}
                            leftValue={stopProfitPrice}
                            leftOnChange={handleStopProfitPriceChange}
                            rightPlaceholder={t('stonks_profit_loss')}
                            rightValue={
                                profitInputMode === 'pl'
                                    ? stopProfitPLInput
                                    : Number.isNaN(Number(stopProfitPL))
                                      ? ''
                                      : stopProfitPL
                            }
                            rightOnChange={handleStopProfitPLChange}
                            inputFontStyle={inputFontStyle}
                        />

                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-subtle] font-[400]"
                            style={[proportStyles.fs12, proportStyles.mt8]}
                        >
                            {t('stonks_price_reaches')}
                            <AppText
                                fontFamily="medium"
                                useFontForAllLanguages
                                className={stopProfitPrice ? 'text-[--color-text] font-[500]' : ''}
                                style={proportStyles.fs12}
                            >
                                {` ${stopProfitPrice || '--'}`}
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

                    <View style={[proportStyles.mt20, proportStyles.pb20]}>
                        <View
                            className="flex flex-row"
                            style={[proportStyles.gap8, proportStyles.mb12]}
                        >
                            <View
                                style={proportStyles.w4}
                                className="bg-[--color-text-down]"
                            ></View>
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[400]"
                                style={proportStyles.fs14}
                            >
                                {t('trade_stop_order_chart_tp_sl_quick_add_sl')}
                            </AppText>
                        </View>
                        <InputPairRow
                            leftPlaceholder={`${t('trade_stop_order_chart_tp_sl_quick_add_sl')} ${t('ok_component_okline_onchart_tooltip_trigger_price')}`}
                            leftValue={stopLossPrice}
                            leftOnChange={handleStopLossPriceChange}
                            rightPlaceholder={t('stonks_profit_loss')}
                            rightValue={
                                lossInputMode === 'pl'
                                    ? stopLossPLInput
                                    : Number.isNaN(Number(stopLossPL))
                                      ? ''
                                      : stopLossPL
                            }
                            rightOnChange={handleStopLossPLChange}
                            inputFontStyle={inputFontStyle}
                        />

                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-subtle] font-[400]"
                            style={[proportStyles.fs12, proportStyles.mt8]}
                        >
                            {t('stonks_price_reaches')}
                            <AppText
                                fontFamily="medium"
                                useFontForAllLanguages
                                className={stopLossPrice ? 'text-[--color-text] font-[500]' : ''}
                                style={proportStyles.fs12}
                            >
                                {` ${stopLossPrice || '--'}`}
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

                    <View style={proportStyles.pt20}>
                        <Button
                            title={
                                loading
                                    ? t('stonks_setting_loading')
                                    : t('commonall_filter_btn_apply')
                            }
                            type={canSubmit ? 'black' : 'disable'}
                            isDisabled={!canSubmit}
                            isRounded
                            fontColor="#000000"
                            style={canSubmit ? { backgroundColor: '#BCFF2F' } : undefined}
                            onPress={handleConfirm}
                        />
                    </View>
                </View>
            </TouchableWithoutFeedback>
        </BottomCard>
    )
}

function InfoRow({ label, value }) {
    return (
        <View className="flex-row items-center justify-between">
            <AppText
                fontFamily="medium"
                className="text-[--color-text-subtle] font-[400]"
                style={proportStyles.fs14}
            >
                {label}
            </AppText>
            <AppText
                fontFamily="medium"
                className="text-[--color-text] font-[600]"
                style={proportStyles.fs14}
                useFontForAllLanguages
            >
                {value || '--'}
            </AppText>
        </View>
    )
}

function InputPairRow({
    leftPlaceholder,
    leftValue,
    leftOnChange,
    rightPlaceholder,
    rightValue,
    rightOnChange,
    inputFontStyle,
}) {
    return (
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
                        placeholder={leftPlaceholder}
                        keyboardType="decimal-pad"
                        maxLength={15}
                        style={[inputFontStyle]}
                        value={leftValue}
                        placeholderTextColor="#afafaf"
                        onChangeText={leftOnChange}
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
                        placeholder={rightPlaceholder}
                        keyboardType="decimal-pad"
                        maxLength={15}
                        style={[inputFontStyle]}
                        value={String(rightValue ?? '')}
                        placeholderTextColor="#afafaf"
                        onChangeText={rightOnChange}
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
    )
}

function Tag({ text, className, textClassName = 'text-[#fff]' }) {
    return (
        <View style={styles.tag} className={className}>
            <AppText className={textClassName} style={styles.tagText} fontFamily="medium">
                {text}
            </AppText>
        </View>
    )
}

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

const styles = StyleSheet.create({
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: scaleUp(22),
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleUp(8),
        // flexWrap: 'wrap',
    },
    tag: {
        borderRadius: scaleUp(4),
        paddingHorizontal: scaleUp(4),
        paddingVertical: scaleUp(1),
    },
    tagText: {
        fontSize: scaleUpFont(12),
    },
})

export default forwardRef(ContractStopProfitDialog)
