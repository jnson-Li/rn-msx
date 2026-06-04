import React, { forwardRef, useId, useMemo, useRef } from 'react'
import { InputAccessoryView, Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useTranslation } from 'react-i18next'

import BottomCard from '@/components/BottomCard'
import AppText from '@/components/AppText'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'
import FloatingTextInput from '@/components/FloatingTextInput'
import Icon from '@/components/Icon'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

function ContractQuantityInputRow(
    { value, unit, unitOptions = [], label, title, onChangeText, onUnitChange, style },
    ref,
) {
    const { t } = useTranslation()
    const sheetRef = useRef(null)
    const quantityInputAccessoryNativeId = `contractQtyDone_${useId().replace(/:/g, '')}`
    const { animatedStyle, openArrow, syncArrow } = useBottomSheetArrowAnimation()
    const options = useMemo(() => {
        const mergedOptions = unitOptions.length ? unitOptions : [unit].filter(Boolean)
        return Array.from(new Set(mergedOptions.filter(Boolean)))
    }, [unit, unitOptions])

    const canSelectUnit = options.length > 1

    const getOptionLabel = (optionUnit) => {
        if (optionUnit === 'USDT') {
            return `${t('rwa_currency_unit_amt')} (USDT)`
        }

        /* 和 RWA 的单位弹窗保持一致：非 USDT 选项直接按“数量(标的单位)”展示。 */
        return `${t('rwa_currency_unit_qty')} (${optionUnit})`
    }

    const handleSelect = (nextUnit) => {
        onUnitChange?.(nextUnit)
        sheetRef.current?.close()
    }

    const dismissKeyboard = () => {
        Keyboard.dismiss()
    }

    return (
        <>
            {Platform.OS === 'ios' ? (
                <InputAccessoryView nativeID={quantityInputAccessoryNativeId}>
                    <View style={styles.keyboardAccessory}>
                        <Pressable
                            accessibilityRole="button"
                            hitSlop={12}
                            onPress={dismissKeyboard}
                            style={styles.keyboardAccessoryDoneHit}
                        >
                            <AppText
                                className="text-[--color-text]"
                                style={styles.keyboardAccessoryDone}
                                fontFamily="medium"
                            >
                                Done
                            </AppText>
                        </Pressable>
                    </View>
                </InputAccessoryView>
            ) : null}

            <View style={style}>
                <FloatingTextInput
                    ref={ref}
                    label={label || t('rwa_currency_unit_qty')}
                    value={value}
                    onChangeText={onChangeText}
                    className="!bg-[--background-color-bg-rh]"
                    containerStyle={styles.priceInput}
                    inputHeight={18}
                    labelStyle={styles.labelStyle}
                    inputFieldProps={{
                        inputAccessoryViewID:
                            Platform.OS === 'ios' ? quantityInputAccessoryNativeId : undefined,
                        returnKeyType: 'done',
                        blurOnSubmit: true,
                        onSubmitEditing: dismissKeyboard,
                    }}
                    rightElement={
                        unit ? (
                            <Pressable
                                disabled={!canSelectUnit}
                                hitSlop={8}
                                onPress={() => {
                                    openArrow()
                                    sheetRef.current?.open()
                                }}
                                style={styles.unitSelector}
                            >
                                <AppText
                                    className="text-[--color-text] font-[500]"
                                    style={styles.unitText}
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    {unit}
                                </AppText>
                                {canSelectUnit ? (
                                    <Animated.View style={animatedStyle}>
                                        <Icon
                                            size={scaleUp(18)}
                                            className="text-[--color-text]"
                                            icon="&#xe62a;"
                                        />
                                    </Animated.View>
                                ) : null}
                            </Pressable>
                        ) : null
                    }
                />
            </View>

            <BottomCard
                ref={sheetRef}
                handleChanges={syncArrow}
                handleAnimate={syncArrow}
                handleDismiss={syncArrow}
            >
                {title ? (
                    <AppText
                        className="text-[--color-text] font-[600]"
                        style={styles.sheetCenterTitle}
                        fontFamily="semibold"
                    >
                        {title}
                    </AppText>
                ) : null}

                {options.map((item) => {
                    const isSelected = item === unit

                    return (
                        <Pressable
                            key={item}
                            onPress={() => handleSelect(item)}
                            style={styles.sheetOptionRow}
                        >
                            <AppText
                                className="text-[--color-text]"
                                style={styles.sheetOptionTitle}
                                fontFamily="regular"
                                useFontForAllLanguages
                            >
                                {getOptionLabel(item)}
                            </AppText>
                            {isSelected ? <ChooseIcon size={scaleUp(16)} /> : null}
                        </Pressable>
                    )
                })}
            </BottomCard>
        </>
    )
}

export default forwardRef(ContractQuantityInputRow)

const styles = StyleSheet.create({
    unitSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleUp(2),
    },
    unitText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
        includeFontPadding: false,
    },
    sheetCenterTitle: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(22),
        textAlign: 'center',
        // marginBottom: scaleUpVertical(16),
    },
    sheetOptionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        paddingVertical: scaleUpVertical(14),
    },
    sheetOptionTitle: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(22),
    },
    priceInput: {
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
    keyboardAccessory: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
        width: '100%',
        paddingHorizontal: scaleUp(12),
        paddingVertical: scaleUpVertical(8),
        backgroundColor: 'rgba(246, 246, 246, 0.96)',
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(60, 60, 67, 0.29)',
    },
    keyboardAccessoryDoneHit: {
        paddingVertical: scaleUpVertical(4),
        paddingHorizontal: scaleUp(4),
    },
    keyboardAccessoryDone: {
        fontSize: scaleUpFont(17),
        lineHeight: scaleUpFont(22),
    },
})
