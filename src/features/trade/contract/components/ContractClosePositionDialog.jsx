import React, {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
} from 'react'
import { Keyboard, Pressable, TouchableWithoutFeedback, View, StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import AppText, { useAppFontStyle } from '@/components/AppText'
import AppButton from '@/components/AppButton'
import BottomCard from '@/components/BottomCard'
import Icon from '@/components/Icon'
import StepSelector from '@/components/StepSelector'
import { Input, InputField } from '@/components/ui'
import { createStockContractOrder } from '@/api/contract'
import { useToast } from '@/hooks/useToast.jsx'
import { useMarkPrice } from '@/features/trade/contract/utils/markPriceStore'
import TradePerpetualBadge from '@/features/trade/shared/components/TradePerpetualBadge'
import FloatingTextInput from '@/components/FloatingTextInput'
import { formatDecimalInput, truncateDecimals, truncateDecimals3 } from '@/utils/utils'
import { proportStyles } from '@/styles/proportStyles'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'
import { ContractInfoHeader } from '@/features/trade/contract/components/ContractInfoHeader'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import { useContractWsVersion } from '@/features/trade/shared/hooks/useContractWsVersion'
import { jsTheme } from '@/theme/jstheme'

const numberSteps = [0, 25, 50, 75, 100]

function ContractClosePositionDialog(_, ref) {
    const { t } = useTranslation()
    const { theme } = useSelector((state) => state.user)
    const toast = useToast()
    const bottomSheetRef = useRef(null)
    const clearQuantityOnNextChangeRef = useRef(false)
    const isManualInputRef = useRef(false)
    const isPriceManuallyClearedRef = useRef(false)
    const [onSuccess, setOnSuccess] = useState(null)
    const [currentPosition, setCurrentPosition] = useState({})
    const [closePositionData, setClosePositionData] = useState({
        price: '',
        quantity: '',
    })
    const [positionNumber, setPositionNumber] = useState(0)
    const [inputSource, setInputSource] = useState('manual')
    const [entrustTypeKey, setEntrustTypeKey] = useState('marketPrice')
    const [isEntrustTypeMenuOpen, setIsEntrustTypeMenuOpen] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const { animatedStyle: entrustTypeArrowAnimatedStyle, syncArrow: syncEntrustTypeArrow } =
        useBottomSheetArrowAnimation()

    const { isV2, config: contractConfig } = useContractWsVersion(currentPosition.symbol)
    // 有配置才截断小数；没有 volPrecision 时不做数量精度限制，避免小仓位被截成 0
    const volPrecision = useMemo(() => {
        const raw = contractConfig?.volPrecision
        if (raw === '' || raw == null) return null
        const precision = Number(raw)
        return Number.isFinite(precision) && precision >= 0 ? precision : null
    }, [contractConfig?.volPrecision])
    const liveMarkPrice = useMarkPrice(currentPosition.symbol)
    const realTimeMarkPrice = useMemo(() => {
        const value = parseFloat(liveMarkPrice ?? currentPosition.markPrice)
        return Number.isFinite(value) ? value : 0
    }, [currentPosition.markPrice, liveMarkPrice])
    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })

    const userInfo = useSelector((state) => state.user.userInfo)
    const useMsxFeeFromPreference = Boolean(userInfo?.preference?.useMsxFee)
    const [useMsxFee, setUseMsxFee] = useState(useMsxFeeFromPreference)

    useEffect(() => {
        setUseMsxFee(Boolean(userInfo?.preference?.useMsxFee))
    }, [userInfo?.preference?.useMsxFee])

    const options = useMemo(
        () => [
            { key: 'marketPrice', label: t('swaptrade_modal_dialog_option_market') },
            { key: 'limitPrice', label: t('ok_component_okline_onchart_limit') },
        ],
        [t],
    )
    const entrustType = useMemo(
        () => options.find((item) => item.key === entrustTypeKey) || options[0],
        [entrustTypeKey, options],
    )

    const calculateExpectedPnL = useMemo(() => {
        const avgPrice = parseFloat(currentPosition.avgPrice)
        const totalVolume = parseFloat(currentPosition.nowVolTotal)
        const currentTotalAmount = parseFloat(currentPosition.nowAmtTotal)
        const isLong = currentPosition.longFlag === 1

        const closePrice =
            entrustType.key === 'limitPrice'
                ? parseFloat(closePositionData.price)
                : realTimeMarkPrice

        const inputAmount = parseFloat(closePositionData.quantity)
        let closeRatio = currentTotalAmount > 0 ? inputAmount / currentTotalAmount : 0
        if (closeRatio > 0.999999) {
            closeRatio = 1
        } else if (closeRatio < 0) {
            closeRatio = 0
        }
        const closeQuantity = totalVolume * closeRatio

        if (
            !closePrice ||
            !closeQuantity ||
            Number.isNaN(closePrice) ||
            Number.isNaN(closeQuantity) ||
            !currentPosition.avgPrice
        ) {
            return {
                pnl: 0,
                isValid: false,
            }
        }

        const priceDiff = isLong ? closePrice - avgPrice : avgPrice - closePrice
        const expectedPnL = priceDiff * closeQuantity

        return {
            pnl: truncateDecimals(expectedPnL, 2),
            isValid: true,
        }
    }, [
        closePositionData.price,
        closePositionData.quantity,
        currentPosition.avgPrice,
        currentPosition.longFlag,
        currentPosition.nowAmtTotal,
        currentPosition.nowVolTotal,
        entrustType.key,
        realTimeMarkPrice,
    ])

    useEffect(() => {
        if (entrustType.key === 'limitPrice' && realTimeMarkPrice) {
            if (isPriceManuallyClearedRef.current) return
            setClosePositionData((prev) => {
                if (prev.price) return prev
                return {
                    ...prev,
                    price: String(realTimeMarkPrice),
                }
            })
        }
    }, [entrustType.key, realTimeMarkPrice])

    useEffect(() => {
        syncEntrustTypeArrow(isEntrustTypeMenuOpen)
    }, [isEntrustTypeMenuOpen, syncEntrustTypeArrow])

    useEffect(() => {
        if (isManualInputRef.current) {
            isManualInputRef.current = false
            return
        }
        if (inputSource === 'slider') return
        if (!currentPosition.nowAmtTotal) return
        setInputSource('slider')
        const calculatedAmount = (parseFloat(currentPosition.nowAmtTotal) * positionNumber) / 100
        const formattedAmount = formatDecimalInput(String(calculatedAmount), 4)
        setClosePositionData((prev) => ({
            ...prev,
            quantity: formattedAmount,
        }))
    }, [currentPosition.nowAmtTotal, inputSource, positionNumber])

    const getSliderDisplayText = useCallback(
        (amountStr) => {
            const total = parseFloat(currentPosition.nowAmtTotal)
            const amount = parseFloat(amountStr)
            if (!amountStr || Number.isNaN(amount) || Number.isNaN(total) || total <= 0) {
                return ''
            }
            const percentage = ((amount / total) * 100).toFixed(2)
            return `${percentage}% (≈${amountStr})`
        },
        [currentPosition.nowAmtTotal],
    )

    const getDisplayText = useCallback(() => {
        const currentAmount = closePositionData.quantity
        if (!currentAmount) return ''

        if (inputSource === 'slider' && currentPosition.nowAmtTotal) {
            return getSliderDisplayText(currentAmount) || currentAmount
        }
        return currentAmount
    }, [closePositionData.quantity, currentPosition.nowAmtTotal, getSliderDisplayText, inputSource])

    const clearQuantityInput = useCallback(() => {
        setInputSource('manual')
        isManualInputRef.current = true
        setClosePositionData((prev) => ({
            ...prev,
            quantity: '',
        }))
        setPositionNumber(0)
    }, [])

    const handleQuantityKeyPress = useCallback(
        ({ nativeEvent }) => {
            if (nativeEvent?.key !== 'Backspace') return
            if (!closePositionData.quantity) return
            // 手动模式下让 Backspace 逐字符删除，不一次性清空
            if (inputSource !== 'slider') return
            clearQuantityOnNextChangeRef.current = true
            clearQuantityInput()
        },
        [clearQuantityInput, closePositionData.quantity, inputSource],
    )

    const handleQuantityChange = useCallback(
        (text) => {
            if (clearQuantityOnNextChangeRef.current) {
                clearQuantityOnNextChangeRef.current = false
                clearQuantityInput()
                return
            }

            // 滑块展示文本被部分删除时，不能走 formatDecimalInput（会把 %≈ 去掉后拼成错误数字）
            if (text.includes('%') || text.includes('≈')) {
                clearQuantityInput()
                return
            }

            let processedText = text

            // slider 模式下首次输入：剥离百分比显示前缀，只保留新输入的字符
            if (inputSource === 'slider' && closePositionData.quantity) {
                const displayPrefix = getSliderDisplayText(closePositionData.quantity)
                if (displayPrefix && text.startsWith(displayPrefix)) {
                    processedText = text.slice(displayPrefix.length)
                } else {
                    clearQuantityInput()
                    return
                }
            }

            setInputSource('manual')
            isManualInputRef.current = true

            let formattedText = formatDecimalInput(processedText, 4)
            const inputAmount = parseFloat(formattedText)
            const maxAmount = parseFloat(currentPosition.nowAmtTotal)
            if (!Number.isNaN(inputAmount) && !Number.isNaN(maxAmount) && inputAmount > maxAmount) {
                formattedText = String(truncateDecimals(currentPosition.nowAmtTotal, 4))
            }

            setClosePositionData((prev) => ({
                ...prev,
                quantity: formattedText,
            }))

            if (formattedText && maxAmount > 0) {
                const newPercentage = Math.min(
                    Math.round((parseFloat(formattedText) / maxAmount) * 100),
                    100,
                )
                setPositionNumber(newPercentage)
            } else {
                setPositionNumber(0)
            }
        },
        [
            clearQuantityInput,
            closePositionData.quantity,
            currentPosition.nowAmtTotal,
            getSliderDisplayText,
            inputSource,
        ],
    )

    const handleMaxAmount = useCallback(() => {
        setInputSource('manual')
        isManualInputRef.current = true
        setClosePositionData((prev) => ({
            ...prev,
            quantity: String(truncateDecimals(currentPosition.nowAmtTotal, 4)),
        }))
        setPositionNumber(100)
    }, [currentPosition.nowAmtTotal])

    const handleSliderValueChange = useCallback(
        (nextPercent) => {
            const normalizedPercent = Math.max(0, Math.min(100, Number(nextPercent) || 0))
            const totalAmount = parseFloat(currentPosition.nowAmtTotal)
            const calculatedAmount = totalAmount > 0 ? (totalAmount * normalizedPercent) / 100 : 0
            const formattedAmount = formatDecimalInput(String(calculatedAmount), 4)

            setInputSource('slider')
            setPositionNumber((prev) => (prev === normalizedPercent ? prev : normalizedPercent))
            setClosePositionData((prev) => {
                if (prev.quantity === formattedAmount) return prev
                return {
                    ...prev,
                    quantity: formattedAmount,
                }
            })
        },
        [currentPosition.nowAmtTotal],
    )

    const clickPositionButton = useCallback(async () => {
        if (submitting) return
        const inputAmount = parseFloat(closePositionData.quantity)
        const totalVolume = parseFloat(currentPosition.nowVolTotal)
        const maxAmount = Number(currentPosition.nowAmtTotal)
        const orderPrice =
            entrustType.key === 'limitPrice'
                ? Number(closePositionData.price)
                : Number(realTimeMarkPrice)

        let closeQuantity
        if (inputSource === 'slider') {
            // 滑杆：始终按持仓数量 × 百分比，避免限价过低时「金额÷限价」被截断成接近全平
            const isCloseAll = positionNumber >= 100
            if (isCloseAll) {
                closeQuantity = totalVolume
            } else {
                const sliderRatio = Math.max(0, Math.min(100, Number(positionNumber) || 0)) / 100
                const rawQuantity = totalVolume * sliderRatio
                closeQuantity =
                    volPrecision == null
                        ? rawQuantity
                        : Number(truncateDecimals3(rawQuantity, volPrecision))
            }
        } else {
            // 手动输入：按原逻辑「USDT 金额 ÷ 价格」换算成交量
            const currentTotalAmount = totalVolume * Number(realTimeMarkPrice)

            // 计算平仓比例并夹在 0~1，避免精度问题导致“差一点点没平完”
            let closeRatio = currentTotalAmount > 0 ? inputAmount / currentTotalAmount : 0
            if (closeRatio > 0.999999) {
                closeRatio = 1
            } else if (closeRatio < 0 || Number.isNaN(closeRatio)) {
                closeRatio = 0
            }

            const isCloseAll =
                positionNumber === 100 || inputAmount >= maxAmount * 0.9999 || closeRatio === 1
            const closeQuantityRaw = isCloseAll
                ? totalVolume
                : orderPrice > 0
                  ? Math.min(inputAmount / orderPrice, totalVolume)
                  : totalVolume * closeRatio
            closeQuantity = isCloseAll
                ? totalVolume
                : volPrecision == null
                  ? closeQuantityRaw
                  : Number(truncateDecimals3(closeQuantityRaw, volPrecision))
        }

        const params = {
            symbol: currentPosition?.symbol,
            posId: currentPosition?.id,
            orderType: entrustType.key === 'limitPrice' ? 1 : 2,
            openType: 2,
            side: currentPosition.longFlag,
            vol: closeQuantity,
            coType: currentPosition.coType,
            useMsxFee,
        }
        if (entrustType.key === 'limitPrice') params.price = closePositionData.price

        try {
            setSubmitting(true)
            const res = await createStockContractOrder(params, { isV2 })
            if (res.extra.code == 0) {
                toast.show({
                    message:
                        entrustType.key === 'limitPrice'
                            ? t('stonks_order_placed')
                            : t('stonks_closing_successful'),
                    type: 'success',
                })
                onSuccess?.()
            } else {
                toast.show({
                    message: res.extra.msg,
                    type: 'error',
                })
            }
        } catch (error) {
            console.error('[ContractClosePositionDialog] submit failed:', error)
            toast.show({
                message: t('trade_contract_close_failed'),
            })
        } finally {
            setClosePositionData((prev) => ({
                ...prev,
                price: '',
            }))
            setSubmitting(false)
            bottomSheetRef.current?.close()
        }
    }, [
        closePositionData.price,
        closePositionData.quantity,
        currentPosition,
        entrustType.key,
        inputSource,
        isV2,
        volPrecision,
        onSuccess,
        positionNumber,
        realTimeMarkPrice,
        submitting,
        t,
        toast,
    ])

    const handleBottomChanges = useCallback((visible) => {
        if (!visible) {
            isPriceManuallyClearedRef.current = false
            setClosePositionData({
                price: '',
                quantity: '',
            })
            setPositionNumber(0)
            setInputSource('manual')
            setEntrustTypeKey('marketPrice')
            setIsEntrustTypeMenuOpen(false)
        }
    }, [])

    useImperativeHandle(ref, () => ({
        open: (currentPosition, callback) => {
            isPriceManuallyClearedRef.current = false
            setCurrentPosition(currentPosition || {})
            setOnSuccess(() => callback)
            setClosePositionData({
                price: '',
                quantity: '',
            })
            setPositionNumber(0)
            setInputSource('manual')
            setEntrustTypeKey('marketPrice')
            setIsEntrustTypeMenuOpen(false)
            bottomSheetRef.current?.open()
        },
        close: () => bottomSheetRef.current?.close(),
    }))

    const isButtonEnabled =
        entrustType.key === 'limitPrice'
            ? parseFloat(closePositionData.price) > 0 && parseFloat(closePositionData.quantity) > 0
            : parseFloat(closePositionData.quantity) > 0
    return (
        <BottomCard ref={bottomSheetRef} handleChanges={handleBottomChanges}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <View>
                    <View style={proportStyles.pb20}>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text]"
                            style={[proportStyles.fs18, { fontWeight: '500' }]}
                        >
                            {t('trade_stop_order_chart_tp_sl_hover_close')}
                        </AppText>
                    </View>

                    <View className="flex-col">
                        <ContractInfoHeader position={currentPosition} />

                        <View
                            className="flex-col border-b border-[--color-background-primary100]"
                            style={[proportStyles.gap12, proportStyles.pb20]}
                        >
                            <InfoRow
                                label={`${t('stonks_mark_price')} (USDT)`}
                                value={truncateDecimals(
                                    liveMarkPrice,
                                    currentPosition?.pricePrecision ?? 2,
                                )}
                            />
                            <InfoRow
                                label={`${t('stonks_opening_prices')} (USDT)`}
                                value={truncateDecimals(
                                    currentPosition.avgPrice,
                                    currentPosition?.pricePrecision ?? 2,
                                )}
                            />
                        </View>
                        <View style={proportStyles.mt20}>
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text-subtle] font-[500]"
                                style={[proportStyles.fs14, proportStyles.mb12]}
                            >
                                {t('investment_price')}
                            </AppText>
                            <View
                                className="flex-row items-center justify-between"
                                style={styles.priceRow}
                            >
                                {entrustType.key === 'limitPrice' ? (
                                    <View
                                        style={[styles.marketPriceField, { paddingHorizontal: 0 }]}
                                    >
                                        <FloatingTextInput
                                            label={`${t('investment_price')} (USDT)`}
                                            value={closePositionData.price}
                                            onChangeText={(text) => {
                                                const formatted = formatDecimalInput(
                                                    text,
                                                    Number(currentPosition.pricePrecision || 2),
                                                )
                                                if (formatted === '') {
                                                    isPriceManuallyClearedRef.current = true
                                                } else {
                                                    isPriceManuallyClearedRef.current = false
                                                }
                                                setClosePositionData((prev) => ({
                                                    ...prev,
                                                    price: formatted,
                                                }))
                                            }}
                                            className="!bg-[--color-background-primary50]"
                                            containerStyle={[
                                                styles.limitPriceInput,
                                                styles.inputBlock,
                                            ]}
                                            inputHeight={18}
                                        />
                                    </View>
                                ) : (
                                    <View
                                        className="bg-[--color-background-primary50] justify-center"
                                        style={[styles.marketPriceField, styles.inputBlock]}
                                    >
                                        <AppText
                                            fontFamily="medium"
                                            className="text-[--color-text-subtle] font-[400]"
                                            style={proportStyles.fs14}
                                        >
                                            {t('swaptrade_modal_dialog_option_market')}
                                        </AppText>
                                    </View>
                                )}
                                <View style={styles.orderTypeBlock}>
                                    <View style={[styles.orderTypeDropdownWrap]}>
                                        <Pressable
                                            onPress={() =>
                                                setIsEntrustTypeMenuOpen((prev) => !prev)
                                            }
                                        >
                                            <View
                                                className="flex-row items-center justify-between bg-[--color-background-primary50]"
                                                style={[styles.orderTypeTrigger, styles.inputBlock]}
                                            >
                                                <AppText
                                                    fontFamily="medium"
                                                    className="text-[--color-text] font-[500]"
                                                    style={[proportStyles.fs14, proportStyles.lh16]}
                                                >
                                                    {entrustType.label}
                                                </AppText>
                                                <Animated.View
                                                    style={entrustTypeArrowAnimatedStyle}
                                                >
                                                    <Icon
                                                        size={16}
                                                        color="--color-text"
                                                        icon="&#xe638;"
                                                    />
                                                </Animated.View>
                                            </View>
                                        </Pressable>
                                        {isEntrustTypeMenuOpen && (
                                            <View
                                                style={[
                                                    styles.orderTypeDropdownMenu,
                                                    { shadowColor: jsTheme[theme].colorText },
                                                ]}
                                                className="bg-[--bg-color]"
                                            >
                                                {options.map((item) => (
                                                    <Pressable
                                                        key={item.key}
                                                        onPress={() => {
                                                            if (item.key === 'limitPrice') {
                                                                isPriceManuallyClearedRef.current = false
                                                                setClosePositionData((prev) => ({
                                                                    ...prev,
                                                                    price: '',
                                                                }))
                                                            }
                                                            setEntrustTypeKey(item.key)
                                                            setIsEntrustTypeMenuOpen(false)
                                                        }}
                                                        style={[styles.orderTypeDropdownItem]}
                                                        className={`${item.key === entrustType.key ? 'bg-[--color-background-primary100]' : ''}`}
                                                    >
                                                        <AppText
                                                            fontFamily="medium"
                                                            className="text-[--color-text] font-[400]"
                                                            style={proportStyles.fs14}
                                                        >
                                                            {item.label}
                                                        </AppText>
                                                    </Pressable>
                                                ))}
                                            </View>
                                        )}
                                    </View>
                                </View>
                            </View>
                        </View>

                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-subtle]"
                            style={[proportStyles.fs14, proportStyles.mt20, proportStyles.mb12]}
                        >
                            {t('swaptrade_input_placeholder_label_amount')} (USDT)
                        </AppText>
                        <View
                            className="bg-[--color-background-primary50] flex-row items-center justify-between"
                            style={[styles.quantityInputBlock, styles.inputBlock]}
                        >
                            <Input
                                variant="outline"
                                isDisabled={false}
                                isInvalid={false}
                                isReadOnly={false}
                                className="w-full border-0 h-[20px] ml-[-8px] flex-1"
                            >
                                <InputField
                                    placeholder={
                                        t('commonall_enterfield_text_please_enter') +
                                        t('commonall_enterfield_text_quantity')
                                    }
                                    keyboardType="numeric"
                                    style={[inputFontStyle]}
                                    value={getDisplayText()}
                                    placeholderTextColor="#afafaf"
                                    onKeyPress={handleQuantityKeyPress}
                                    onChangeText={handleQuantityChange}
                                    className="text-[--color-text]"
                                />
                            </Input>
                            <Pressable onPress={handleMaxAmount}>
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text-green-deep] font-[500]"
                                    style={proportStyles.fs14}
                                >
                                    {t('commonall_column_tab_all')}
                                </AppText>
                            </Pressable>
                        </View>
                    </View>

                    <View style={[proportStyles.mb10]}>
                        <StepSelector
                            steps={numberSteps}
                            value={positionNumber}
                            onValueChange={handleSliderValueChange}
                            customSymbol="%"
                            emitOnDrag
                        />

                        <View
                            className="flex-row items-center justify-between"
                            style={proportStyles.pt20}
                        >
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text-subtle] font-[400]"
                                style={proportStyles.fs14}
                            >
                                {t('trade_contract_position_quantity')}
                            </AppText>
                            <AppText
                                fontFamily="medium"
                                useFontForAllLanguages
                                className="text-[--color-text] font-[600]"
                                style={proportStyles.fs14}
                            >
                                {truncateDecimals(currentPosition.nowAmtTotal, 4)} USDT
                            </AppText>
                        </View>

                        <View
                            className="flex-row items-center justify-between"
                            style={proportStyles.pt12}
                        >
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text-subtle] font-[400]"
                                style={proportStyles.fs14}
                            >
                                {t('stonks_pnL_estimated')}
                            </AppText>
                            <AppText
                                fontFamily="medium"
                                useFontForAllLanguages
                                className={`text-[${calculateExpectedPnL.pnl > 0 ? '--color-text-up' : calculateExpectedPnL.pnl === 0 ? '--color-text-subtle' : '--color-text-down'}] font-[600]`}
                                style={proportStyles.fs14}
                            >
                                {calculateExpectedPnL.pnl > 0 ? '+' : ''}
                                {calculateExpectedPnL.pnl} USDT
                            </AppText>
                        </View>
                    </View>

                    <View style={proportStyles.mt20}>
                        <AppButton
                            type="contrast"
                            disabled={!isButtonEnabled || submitting}
                            className="rounded-full"
                            style={proportStyles.h44}
                            onPress={clickPositionButton}
                        >
                            {submitting
                                ? t('stonks_setting_loading')
                                : t('commonall_filter_btn_apply')}
                        </AppButton>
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

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

const styles = StyleSheet.create({
    priceRow: {
        gap: scaleUp(10),
    },
    marketPriceField: {
        flex: 1,
        height: scaleUp(40),
        borderRadius: scaleUp(8),
        paddingHorizontal: scaleUp(12),
    },
    orderTypeBlock: {
        width: '31%',
    },
    orderTypeDropdownWrap: {
        position: 'relative',
    },
    quantityInputBlock: {
        height: scaleUp(40),
        borderRadius: scaleUp(8),
        paddingHorizontal: scaleUp(12),
        borderRadius: scaleUp(8),
        paddingHorizontal: scaleUp(12),
    },
    orderTypeTrigger: {
        height: scaleUp(40),
        borderRadius: scaleUp(8),
        paddingHorizontal: scaleUp(12),
    },
    orderTypeDropdownMenu: {
        position: 'absolute',
        top: scaleUp(44),
        left: 0,
        right: 0,
        minWidth: scaleUp(70),
        padding: scaleUp(8),
        borderRadius: scaleUp(8),
        zIndex: 20,
        elevation: 8,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
    },
    orderTypeDropdownItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: scaleUp(6),
        paddingHorizontal: scaleUp(8),
        paddingVertical: scaleUp(8),
    },

    limitPriceInput: {
        height: scaleUp(40),
        borderRadius: scaleUp(8),
        paddingHorizontal: scaleUp(12),
        marginTop: 0,
    },
    inputBlock: {
        borderRadius: scaleUp(8),
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: scaleUp(20),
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

export default forwardRef(ContractClosePositionDialog)
