import React, { useState, forwardRef, useCallback, useRef, useImperativeHandle } from 'react'
import { View, Pressable, Keyboard, TouchableWithoutFeedback } from 'react-native'
import { useTranslation } from 'react-i18next'

import BottomCard from '@/components/BottomCard'
import AppButton from '@/components/AppButton'
import Icon from '@/components/Icon'
import DropdownSelector from '@/components/DropdownSelector'
import { Input, InputField } from '@/components/ui'
import AppText, { useAppFontStyle } from '@/components/AppText'
import { useToast } from '@/hooks/useToast.jsx'
import { addMarginToIsolatedPosition } from '@/api/contract.js'
import { subtractAbsInOrder, truncateDecimals, formatDecimalInput } from '@/utils/utils'
import { ps } from '@/utils/size-matters'
import { proportStyles } from '@/styles/proportStyles'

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

const ContractAdjustMarginDialog = forwardRef(({ availableBalance = 0 }, ref) => {
    const [currentPosition, setCurrentPosition] = useState({})
    const { t } = useTranslation()
    const adjustOpctions = [
        { label: t('swaptrade_token_detail_list_textarea_add'), key: 'addMargin' },
        { label: t('swaptrade_token_detail_list_textarea_reduce'), key: 'reduceMargin' },
    ]
    const [changeSelected, setChangeSelected] = useState(adjustOpctions[0])
    const [maxAdjustableMargin, setMaxAdjustableMargin] = useState(0)
    const [marginNumber, setMarginNumber] = useState('')
    const bottomSheetRef = useRef(null)
    const onSuccessRef = useRef(null)
    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })
    const toast = useToast()

    const getMaxAdjustableMargin = useCallback(() => {
        if (changeSelected.key === 'addMargin') {
            return Number(maxAdjustableMargin)
        }
        if (Number(currentPosition.posMargin) <= Number(currentPosition.useMargin)) {
            return 0
        }
        return Number(subtractAbsInOrder(currentPosition.posMargin, currentPosition.useMargin))
    }, [
        changeSelected.key,
        maxAdjustableMargin,
        currentPosition.posMargin,
        currentPosition.useMargin,
    ])

    const handleAllBtn = () => {
        const maxValue = getMaxAdjustableMargin()
        if (maxValue > 0) {
            setMarginNumber(maxValue.toString())
        }
    }

    const calculateLiquidationPrice = (adjustedAmount) => {
        const fallbackLiq = formatDisplayLiq(currentPosition?.liqPrice)
        if (!currentPosition?.symbol || adjustedAmount === '') {
            return fallbackLiq
        }

        const amount = Number(adjustedAmount) || 0
        if (amount === 0) return fallbackLiq

        let totalMargin
        if (changeSelected.key === 'addMargin') {
            totalMargin = Number(currentPosition.posMargin) + amount
        } else {
            totalMargin = Number(currentPosition.posMargin) - amount
            if (totalMargin < Number(currentPosition.useMargin)) {
                totalMargin = Number(currentPosition.useMargin)
            }
        }

        const positionValue = Number(currentPosition.nowAmtTotal)
        if (!Number.isFinite(positionValue) || positionValue <= 0) return fallbackLiq

        const maintenanceMargin = resolveMaintenanceMargin(currentPosition, positionValue)
        if (maintenanceMargin == null) return fallbackLiq

        const availableMargin = totalMargin - maintenanceMargin
        const avgPrice = Number(currentPosition.avgPrice)
        if (!Number.isFinite(avgPrice) || avgPrice <= 0) return fallbackLiq

        const liquidationPrice =
            Number(currentPosition.longFlag) === 1
                ? avgPrice * (1 - availableMargin / positionValue)
                : avgPrice * (1 + availableMargin / positionValue)

        if (!Number.isFinite(liquidationPrice) || liquidationPrice < 0) return fallbackLiq
        return truncateDecimals(liquidationPrice, 2)
    }

    const handleBottomChanges = (visible) => {
        if (visible) {
            setChangeSelected(adjustOpctions[0])
            setMaxAdjustableMargin(Number(availableBalance) || 0)
            return
        }
        setMarginNumber('')
        onSuccessRef.current = null
    }

    const handleCorfirm = () => {
        const params = {
            posId: currentPosition.id,
            amt: marginNumber,
            optType: changeSelected.key === 'addMargin' ? 1 : 2,
        }
        addMarginToIsolatedPosition(params)
            .then(() => {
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
                            <DropdownSelector
                                renderTrigger={() => (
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
                                            <Icon
                                                size={ps(16)}
                                                color="--color-text"
                                                icon="&#xe638;"
                                            />
                                        </View>
                                    </View>
                                )}
                                renderItem={(item) => (
                                    <View
                                        className="w-full flex-row justify-center items-center"
                                        style={[proportStyles.ph8, proportStyles.pv8]}
                                    >
                                        <AppText
                                            fontFamily="medium"
                                            className="text-[--color-text] font-[400]"
                                            style={proportStyles.fs14}
                                        >
                                            {item.label}
                                        </AppText>
                                    </View>
                                )}
                                dropdownStyle={styles.dropdown}
                                options={adjustOpctions}
                                disabledKeys={[
                                    subtractAbsInOrder(
                                        currentPosition.posMargin,
                                        currentPosition.useMargin,
                                    ) <= 0 && 'reduceMargin',
                                ]}
                                defaultSelectedKey={changeSelected.key}
                                onSelect={(opction) => {
                                    setChangeSelected(opction)
                                }}
                            />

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
                                        if (Number(number) > getMaxAdjustableMargin()) {
                                            setMarginNumber(getMaxAdjustableMargin().toString())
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
                                    {currentPosition.posMargin + ' USDT'}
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
                                    {getMaxAdjustableMargin() + ' USDT'}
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
                                disabled={!marginNumber}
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
    dropdown: {
        top: ps(25),
        left: ps(-5),
        minWidth: ps(100),
    },
}

export default ContractAdjustMarginDialog
