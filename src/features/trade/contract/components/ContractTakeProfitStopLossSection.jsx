import React, { useCallback } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppText from '@/components/AppText'
import FloatingTextInput from '@/components/FloatingTextInput'
import { Checkbox, CheckboxIndicator, CheckboxIcon } from '@/components/ui/checkbox'
import { CheckIcon } from '@/components/ui/icon'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { formatDecimalInput, getDecimalInputMaxLength } from '@/utils/utils'

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)

export default function ContractTakeProfitStopLossSection({
    enabled,
    onEnabledChange,
    takeProfitPrice,
    stopLossPrice,
    onTakeProfitChange,
    onStopLossChange,
    pricePrecision = 2,
    style,
}) {
    const { t, i18n } = useTranslation()
    const space = i18n.language === 'en' ? ' ' : ''
    const tpLabel = `${t('trade_stop_order_chart_tp_sl_quick_add_tp')}${space}${t('rwa_price_label')}`
    const slLabel = `${t('trade_stop_order_chart_tp_sl_quick_add_sl')}${space}${t('rwa_price_label')}`
    const toggleLabel = `${t('trade_contract_tp_sl')}`

    return (
        <View style={style}>
            <View style={styles.checkboxRow}>
                <Checkbox
                    value="contract-order-tp-sl"
                    size="sm"
                    isChecked={enabled}
                    onChange={onEnabledChange}
                >
                    <CheckboxIndicator
                        className={
                            enabled
                                ? 'border-0 bg-[--color-text]'
                                : 'border border-[--color-icon-subtle] bg-[--bg-color]'
                        }
                    >
                        <CheckboxIcon as={CheckIcon} className="text-[--bg-color]" />
                    </CheckboxIndicator>
                </Checkbox>
                <Pressable
                    onPress={() => onEnabledChange?.(!enabled)}
                    hitSlop={8}
                    style={styles.toggleLabelPressable}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.toggleLabel}
                        fontFamily="medium"
                    >
                        {toggleLabel}
                    </AppText>
                </Pressable>
            </View>

            {enabled ? (
                <View style={styles.inputs}>
                    <FloatingUnitField
                        label={tpLabel}
                        value={takeProfitPrice}
                        onChangeText={onTakeProfitChange}
                        pricePrecision={pricePrecision}
                    />
                    <FloatingUnitField
                        label={slLabel}
                        value={stopLossPrice}
                        onChangeText={onStopLossChange}
                        pricePrecision={pricePrecision}
                        style={styles.secondInput}
                    />
                </View>
            ) : null}
        </View>
    )
}

function FloatingUnitField({
    label,
    value,
    onChangeText,
    pricePrecision = 2,
    unit = 'USDT',
    style,
}) {
    const handleChangeText = useCallback(
        (text) => {
            onChangeText?.(formatDecimalInput(text, pricePrecision))
        },
        [onChangeText, pricePrecision],
    )

    return (
        <View style={style}>
            <FloatingTextInput
                label={label}
                value={value}
                onChangeText={handleChangeText}
                className="!bg-[--background-color-bg-rh]"
                containerStyle={styles.floatInput}
                inputHeight={18}
                labelStyle={styles.floatLabel}
                inputFieldProps={{
                    maxLength: getDecimalInputMaxLength(value, pricePrecision),
                }}
                rightElement={
                    unit ? (
                        <AppText
                            className="text-[--color-text] font-[500]"
                            style={styles.unitText}
                            fontFamily="medium"
                            useFontForAllLanguages
                        >
                            {unit}
                        </AppText>
                    ) : null
                }
            />
        </View>
    )
}

const styles = StyleSheet.create({
    checkboxRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleUp(4),
    },
    toggleLabelPressable: {
        flexShrink: 1,
    },
    toggleLabel: {
        fontSize: scaleUpFont(14),
    },
    inputs: {
        marginTop: scaleUp(8),
    },
    secondInput: {
        marginTop: scaleUp(8),
    },
    unitText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
        includeFontPadding: false,
    },
    floatInput: {
        height: scaleUpVertical(40),
        borderRadius: scaleUp(8),
        paddingHorizontal: scaleUp(12),
        marginTop: scaleUp(0),
    },
    floatLabel: {
        fontSize: scaleUpFont(14),
    },
})
