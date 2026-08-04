import React, {
    useState,
    forwardRef,
    useCallback,
    useRef,
    useImperativeHandle,
    useEffect,
} from 'react'
import { View, Pressable, Keyboard, TouchableWithoutFeedback } from 'react-native'
import Animated from 'react-native-reanimated'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import BottomCard from '@/components/BottomCard'
import AppButton from '@/components/AppButton'
import Icon from '@/components/Icon'
import { Input, InputField } from '@/components/ui'
import AppText, { useAppFontStyle } from '@/components/AppText'
import { useToast } from '@/hooks/useToast.jsx'
import { addMarginToIsolatedPosition } from '@/api/contract.js'
import BigNumber from 'bignumber.js'
import {
    subtractAbsInOrder,
    truncateDecimals,
    formatDecimalInput,
    formatNumberWithCommasFixed2,
    truncateDecimalTrimZero,
} from '@/utils/utils'
import { ps } from '@/utils/size-matters'
import { proportStyles } from '@/styles/proportStyles'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import { jsTheme } from '@/theme/jstheme'

/** 维持保证金：优先用持仓里的维持保证金率，其次接口字段名 holdMarginRate，最后用 maintMargin */
const resolveMaintenanceMargin = (position, positionValue) => {
    const ratioRaw = Number(position?.holdMarginRatio)
    const ratioAlt = Number(position?.holdMarginRate)
    const ratio = Number.isFinite(ratioRaw) && ratioRaw > 0 ? ratioRaw : ratioAlt
    if (Number.isFinite(ratio) && ratio > 0) {
        return positionValue * ratio
    }
    const mm = Number(position?.maintMargin)
    if (Number.isFinite(mm) && mm > 0) {
        return mm
    }
    return null
}

const formatDisplayLiq = (raw) => {
    if (raw == null || raw === '') return '0'
    const n = Number(raw)
    if (!Number.isFinite(n) || n === 0) return '0'
    return truncateDecimals(n, 2)
}

function toSafeNumber(value) {
    const nextValue = Number(value)
    return Number.isFinite(nextValue) ? nextValue : 0
}

function formatUsdtAmount(value) {
    return formatNumberWithCommasFixed2(value, '0.00', 2)
}

const ContractAdjustMarginDialog = forwardRef(({ availableBalance = 0, balance }, ref) => {
    const [currentPosition, setCurrentPosition] = useState({})
    const { t } = useTranslation()
    const { theme } = useSelector((state) => state.user)
    const adjustOpctions = [
        { label: t('swaptrade_token_detail_list_textarea_add'), key: 'addMargin' },
        { label: t('swaptrade_token_detail_list_textarea_reduce'), key: 'reduceMargin' },
    ]
    const [changeSelected, setChangeSelected] = useState(adjustOpctions[0])
    const [isAdjustTypeMenuOpen, setIsAdjustTypeMenuOpen] = useState(false)
    const [maxAdjustableMargin, setMaxAdjustableMargin] = useState(0)
    const [marginNumber, setMarginNumber] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const bottomSheetRef = useRef(null)
    const onSuccessRef = useRef(null)
    const submittingRef = useRef(false)
    const { animatedStyle: adjustTypeArrowAnimatedStyle, syncArrow: syncAdjustTypeArrow } =
        useBottomSheetArrowAnimation()
    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })
    const toast = useToast()
    const isConfirmDisabled = toSafeNumber(marginNumber) <= 0 || submitting
    const isReduceMarginDisabled =
        subtractAbsInOrder(currentPosition.posMargin, currentPosition.useMargin) <= 0

    useEffect(() => {
        syncAdjustTypeArrow(isAdjustTypeMenuOpen)
    }, [isAdjustTypeMenuOpen, syncAdjustTypeArrow])

    const getMaxAdjustableMargin = useCallback(() => {
        if (changeSelected.key === 'addMargin') {
            return toSafeNumber(maxAdjustableMargin)
        }
        if (toSafeNumber(currentPosition.posMargin) <= toSafeNumber(currentPosition.useMargin)) {
            return 0
        }
        return toSafeNumber(
            subtractAbsInOrder(currentPosition.posMargin, currentPosition.useMargin),
        )
    }, [
        changeSelected.key,
        maxAdjustableMargin,
        currentPosition.posMargin,
        currentPosition.useMargin,
    ])

    const handleAllBtn = () => {
        const maxValue = getMaxAdjustableMargin()
        if (maxValue > 0) {
            setMarginNumber(truncateDecimalTrimZero(maxValue, 2))
        }
    }

    const calculateLiquidationPrice = (adjustedAmount) => {
        const fallbackLiq = formatDisplayLiq(currentPosition?.liqPrice)
        if (!currentPosition?.symbol || adjustedAmount === '') {
            return fallbackLiq
        }

        const amount = toSafeNumber(adjustedAmount)
        if (amount === 0) return fallbackLiq

        let totalMargin
        if (changeSelected.key === 'addMargin') {
            totalMargin = toSafeNumber(currentPosition.posMargin) + amount
        } else {
            totalMargin = toSafeNumber(currentPosition.posMargin) - amount
            if (totalMargin < toSafeNumber(currentPosition.useMargin)) {
                totalMargin = toSafeNumber(currentPosition.useMargin)
            }
        }

        // 使用开仓价值
        const openPositionValue =
            toSafeNumber(currentPosition.avgPrice) * toSafeNumber(currentPosition.nowVolTotal)
        if (!Number.isFinite(openPositionValue) || openPositionValue <= 0) return fallbackLiq

        const maintenanceMargin = resolveMaintenanceMargin(
            currentPosition,
            currentPosition.nowAmtTotal,
        )
        if (maintenanceMargin == null) return fallbackLiq

        const availableMargin = totalMargin - maintenanceMargin
        const avgPrice = toSafeNumber(currentPosition.avgPrice)
        if (!Number.isFinite(avgPrice) || avgPrice <= 0) return fallbackLiq

        const liquidationPrice =
            toSafeNumber(currentPosition.longFlag) === 1
                ? avgPrice * (1 - availableMargin / openPositionValue)
                : avgPrice * (1 + availableMargin / openPositionValue)

        if (!Number.isFinite(liquidationPrice) || liquidationPrice <= 0)
            return formatNumberWithCommasFixed2(0, '0.00')
        const isLong = toSafeNumber(currentPosition.longFlag) === 1
        return new BigNumber(liquidationPrice)
            .decimalPlaces(2, isLong ? BigNumber.ROUND_UP : BigNumber.ROUND_DOWN)
            .toFixed(2)
    }

    const handleBottomChanges = (visible) => {
        if (visible) {
            setChangeSelected(adjustOpctions[0])
            // 计算最大调整保证金 直接使用账户余额
            setMaxAdjustableMargin(toSafeNumber(balance))
            setIsAdjustTypeMenuOpen(false)
            return
        }
        setMarginNumber('')
        setIsAdjustTypeMenuOpen(false)
        submittingRef.current = false
        setSubmitting(false)
        onSuccessRef.current = null
    }

    const handleCorfirm = () => {
        if (isConfirmDisabled || submittingRef.current) {
            return
        }

        submittingRef.current = true
        setSubmitting(true)
        const params = {
            posId: currentPosition.id,
            amt: marginNumber,
            optType: changeSelected.key === 'addMargin' ? 1 : 2,
        }
        addMarginToIsolatedPosition(params)
            .then((res) => {
                if (res.extra.code === 0) {
                    toast.show({
                        message:
                            t('a11y_web_icon_success_universal_default') +
                            changeSelected.label +
                            t('stonks_margin') +
                            marginNumber +
                            'USDT',
                        type: 'success',
                    })
                    onSuccessRef.current?.()
                    bottomSheetRef.current?.close()
                } else {
                    toast.show({
                        message: res.extra.msg,
                    })
                    submittingRef.current = false
                    setSubmitting(false)
                }
            })
            .catch(() => {
                toast.show({
                    message:
                        t('commonall_resultpage_tag_failed') +
                        changeSelected.label +
                        t('stonks_margin') +
                        marginNumber +
                        'USDT',
                })
                submittingRef.current = false
                setSubmitting(false)
            })
    }

    useImperativeHandle(ref, () => ({
        open: (data, onSuccess) => {
            setCurrentPosition(data)
            onSuccessRef.current = onSuccess || null
            bottomSheetRef.current?.open()
        },
    }))

    return (
        <BottomCard ref={bottomSheetRef} handleChanges={handleBottomChanges}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
                <View>
                    <View>
                        <View className="flex-row items-center justify-between">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[600]"
                                style={proportStyles.fs16}
                            >
                                {t('stonks_adjust_margin')}
                            </AppText>
                        </View>
                    </View>
                    <View style={proportStyles.mt20}>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-subtle] font-[400]"
                            style={[proportStyles.fs14, proportStyles.mb9]}
                        >
                            {t('swaptrade_input_placeholder_label_total')}(USDT)
                        </AppText>
                        <View
                            className="bg-[--color-background-primary50] flex-row items-center justify-between"
                            style={[proportStyles.p12, proportStyles.br5]}
                        >
                            <View style={styles.dropdownWrap}>
                                <Pressable onPress={() => setIsAdjustTypeMenuOpen((prev) => !prev)}>
                                    <View>
                                        <View
                                            className="flex-row items-center justify-between bg-[--color-background-primary50]"
                                            style={proportStyles.br5}
                                        >
                                            <AppText
                                                fontFamily="medium"
                                                className="text-[--color-text] font-[500]"
                                                style={[proportStyles.fs14, proportStyles.lh16]}
                                            >
                                                {changeSelected.label}
                                            </AppText>
                                            <Animated.View style={adjustTypeArrowAnimatedStyle}>
                                                <Icon
                                                    size={ps(16)}
                                                    color="--color-text"
                                                    icon="&#xe638;"
                                                />
                                            </Animated.View>
                                        </View>
                                    </View>
                                </Pressable>
                                {isAdjustTypeMenuOpen && (
                                    <View
                                        style={[
                                            styles.dropdownMenu,
                                            { shadowColor: jsTheme[theme].colorText },
                                        ]}
                                        className="bg-[--bg-color]"
                                    >
                                        {adjustOpctions.map((option) => {
                                            const isDisabled =
                                                option.key === 'reduceMargin' &&
                                                isReduceMarginDisabled
                                            const isActive = option.key === changeSelected.key

                                            return (
                                                <Pressable
                                                    key={option.key}
                                                    disabled={isDisabled}
                                                    onPress={() => {
                                                        setChangeSelected(option)
                                                        setIsAdjustTypeMenuOpen(false)
                                                    }}
                                                    style={[
                                                        styles.dropdownItem,
                                                        isDisabled && styles.dropdownItemDisabled,
                                                    ]}
                                                    className={
                                                        isActive
                                                            ? 'bg-[--color-background-primary100]'
                                                            : ''
                                                    }
                                                >
                                                    <AppText
                                                        fontFamily="medium"
                                                        className="text-[--color-text] font-[400]"
                                                        style={proportStyles.fs14}
                                                    >
                                                        {option.label}
                                                    </AppText>
                                                </Pressable>
                                            )
                                        })}
                                    </View>
                                )}
                            </View>

                            <Input
                                variant="outline"
                                isDisabled={false}
                                isInvalid={false}
                                isReadOnly={false}
                                className="w-full border-0 h-[20px] ml-[5px] flex-1"
                            >
                                <InputField
                                    placeholder="0"
                                    keyboardType="numeric"
                                    maxLength={11}
                                    style={[inputFontStyle]}
                                    value={marginNumber}
                                    placeholderTextColor="#afafaf"
                                    onChangeText={(number) => {
                                        if (toSafeNumber(number) > getMaxAdjustableMargin()) {
                                            setMarginNumber(
                                                truncateDecimalTrimZero(
                                                    getMaxAdjustableMargin(),
                                                    2,
                                                ),
                                            )
                                            return
                                        }
                                        setMarginNumber(formatDecimalInput(number, 2).toString())
                                    }}
                                    className="text-[--color-text]"
                                />
                            </Input>
                            <Pressable onPress={handleAllBtn}>
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text-green-deep] font-[400]"
                                    style={proportStyles.fs14}
                                >
                                    {t('commonall_column_tab_all')}
                                </AppText>
                            </Pressable>
                        </View>
                        <View style={proportStyles.mt20}>
                            <View className="flex-row items-center justify-between py-1">
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text-subtle] font-[400]"
                                    style={proportStyles.fs12}
                                >
                                    {t('stonks_current_position_margin')}
                                </AppText>
                                <AppText
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                    className="text-[--color-text] font-[600]"
                                    style={proportStyles.fs12}
                                >
                                    {formatUsdtAmount(currentPosition.posMargin) + ' USDT'}
                                </AppText>
                            </View>
                            <View className="flex-row items-center justify-between py-3">
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text-subtle] font-[400]"
                                    style={proportStyles.fs12}
                                >
                                    {t('commonall_enterfield_btn_max') + changeSelected.label}
                                </AppText>
                                <AppText
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                    className="text-[--color-text] font-[600]"
                                    style={proportStyles.fs12}
                                >
                                    {formatUsdtAmount(getMaxAdjustableMargin()) + ' USDT'}
                                </AppText>
                            </View>
                            <View className="flex-row items-center justify-between py-1">
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text-subtle] font-[400]"
                                    style={proportStyles.fs12}
                                >
                                    {t('stonks_est_liq_price_after_adjustment')}
                                </AppText>
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text] font-[600]"
                                    style={proportStyles.fs12}
                                    useFontForAllLanguages
                                >
                                    {calculateLiquidationPrice(marginNumber) + ' USDT'}
                                </AppText>
                            </View>
                        </View>
                        <View style={proportStyles.pt20}>
                            <AppButton
                                type="contrast"
                                disabled={isConfirmDisabled}
                                className="rounded-full"
                                style={proportStyles.h44}
                                onPress={handleCorfirm}
                            >
                                {t('commonall_filter_btn_apply')}
                            </AppButton>
                        </View>
                    </View>
                </View>
            </TouchableWithoutFeedback>
        </BottomCard>
    )
})

const styles = {
    dropdownWrap: {
        position: 'relative',
    },
    dropdownMenu: {
        position: 'absolute',
        top: ps(25),
        left: ps(-5),
        minWidth: ps(100),
        padding: ps(8),
        borderRadius: ps(8),
        zIndex: 20,
        elevation: 8,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
    },
    dropdownItem: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: ps(8),
        paddingVertical: ps(8),
        borderRadius: ps(6),
    },
    dropdownItemDisabled: {
        opacity: 0.35,
    },
}

export default ContractAdjustMarginDialog
