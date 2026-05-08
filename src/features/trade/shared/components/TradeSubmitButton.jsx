import React from 'react'
import { StyleSheet } from 'react-native'

import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

const variantClassName = {
    buy: 'bg-[--color-text-up]',
    sell: 'bg-[--color-text-down]',
    disabled: 'bg-[--color-text-subtle-weak]',
}

export default function TradeSubmitButton({
    title,
    variant = 'buy',
    disabled = false,
    theme = 'dark',
    style,
    onPress,
}) {
    const resolvedVariant = disabled ? 'disabled' : variant

    return (
        <AppButton
            onPress={onPress}
            disabled={disabled}
            style={[styles.button, disabled && styles.disabled, style]}
            className={variantClassName[resolvedVariant] || variantClassName.buy}
        >
            <AppText
                style={styles.text}
                className={
                    theme === 'light' ? 'text-[--color-text-white]' : 'text-[--color-text-dark]'
                }
                fontFamily="medium"
            >
                {title}
            </AppText>
        </AppButton>
    )
}

const styles = StyleSheet.create({
    button: {
        width: '100%',
        height: scaleUpVertical(40),
        marginTop: scaleUpVertical(14),
        borderRadius: scaleUp(999),
        alignItems: 'center',
        justifyContent: 'center',
    },
    disabled: {
        opacity: 0.5,
    },
    text: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(24),
        fontWeight: '500',
    },
})
