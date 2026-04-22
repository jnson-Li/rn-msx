import React, { useMemo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppActionSheet from '@/components/AppActionSheet'
import AppText from '@/components/AppText'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'
import FloatingTextInput from '@/components/FloatingTextInput'
import Icon from '@/components/Icon'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

export default function TradeQuantityInputRow({
    value,
    unit,
    unitOptions = [],
    label,
    title,
    onChangeText,
    onUnitChange,
    style,
}) {
    const { t } = useTranslation()
    const [isOpen, setIsOpen] = useState(false)
    const options = useMemo(() => {
        const mergedOptions = unitOptions.length ? unitOptions : [unit].filter(Boolean)
        return Array.from(new Set(mergedOptions.filter(Boolean)))
    }, [unit, unitOptions])

    const canSelectUnit = options.length > 1

    const handleSelect = (nextUnit) => {
        onUnitChange?.(nextUnit)
        setIsOpen(false)
    }

    return (
        <>
            <View style={style}>
                <FloatingTextInput
                    label={label || t('rwa_currency_unit_qty')}
                    value={value}
                    onChangeText={onChangeText}
                    className="!bg-[--background-color-bg-rh]"
                    rightElement={
                        unit ? (
                            <Pressable
                                disabled={!canSelectUnit}
                                hitSlop={8}
                                onPress={() => setIsOpen(true)}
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
                                    <Icon
                                        size={scaleUp(18)}
                                        className="text-[--color-text]"
                                        icon="&#xe62a;"
                                    />
                                ) : null}
                            </Pressable>
                        ) : null
                    }
                />
            </View>

            <AppActionSheet
                isOpen={isOpen}
                title={title || t('rwa_currency_unit_qty')}
                // snapPoints={[32]}
                onClose={() => setIsOpen(false)}
            >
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
            </AppActionSheet>
        </>
    )
}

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
    sheetOptionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        // paddingHorizontal: scaleUp(16),
        paddingVertical: scaleUpVertical(14),
    },
    sheetOptionTitle: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(22),
    },
})
