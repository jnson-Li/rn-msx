import React from 'react'
import { StyleSheet, View } from 'react-native'

import AppText from '@/components/AppText'
import { Input, InputField } from '@/components/ui'
import { useAppFontStyle } from '@/components/AppText'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

export default function TradeTextInputCard({
    label,
    value,
    placeholder = '0.0',
    editable = true,
    keyboardType = 'numeric',
    maxLength,
    onChangeText,
    style,
}) {
    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })

    return (
        <View style={[styles.container, style]} className="bg-[--color-background-primary100]">
            {label ? (
                <AppText
                    className="text-[--color-text-primary] font-[500]"
                    style={styles.label}
                    fontFamily="medium"
                >
                    {label}
                </AppText>
            ) : null}
            <Input
                style={styles.input}
                variant="outline"
                size="md"
                isDisabled={!editable}
                isInvalid={false}
                isReadOnly={!editable}
            >
                <InputField
                    placeholder={placeholder}
                    keyboardType={keyboardType}
                    maxLength={maxLength}
                    style={[styles.inputField, inputFontStyle]}
                    value={value}
                    placeholderTextColor="#afafaf"
                    onChangeText={onChangeText}
                    className="text-[--color-text]"
                />
            </Input>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        height: scaleUpVertical(44),
        borderRadius: scaleUp(6),
        paddingHorizontal: scaleUp(10),
        paddingTop: scaleUpVertical(4),
        justifyContent: 'center',
    },
    label: {
        fontSize: scaleUpFont(11),
        lineHeight: scaleUpFont(14),
        includeFontPadding: false,
    },
    input: {
        height: scaleUpVertical(22),
        borderWidth: 0,
        backgroundColor: 'transparent',
    },
    inputField: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(18),
        includeFontPadding: false,
        paddingHorizontal: 0,
        paddingVertical: 0,
    },
})
