import React, { forwardRef, useMemo, useRef } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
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
    const { animatedStyle, openArrow, syncArrow } = useBottomSheetArrowAnimation()
    const options = useMemo(() => {
        const mergedOptions = unitOptions.length ? unitOptions : [unit].filter(Boolean)
        return Array.from(new Set(mergedOptions.filter(Boolean)))
    }, [unit, unitOptions])

    const canSelectUnit = options.length > 1

    const handleSelect = (nextUnit) => {
        onUnitChange?.(nextUnit)
        sheetRef.current?.close()
    }

    return (
        <>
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
                                className="text-[--color-text] font-[500]"
                                style={styles.sheetOptionTitle}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {item}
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
        paddingHorizontal: scaleUp(12),
        marginTop: scaleUp(12),
    },
    labelStyle: {
        fontSize: scaleUpFont(14),
    },
})
