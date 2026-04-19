import React, { ReactNode, useMemo, useState } from 'react'
import {
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TextInputProps,
    View,
    Pressable,
    StyleProp,
    ViewStyle,
    TextStyle,
} from 'react-native'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'
import { useAppFontStyle } from '@/components/AppText'

type FormInputProps = TextInputProps & {
    label?: string
    error?: string
    leftIcon?: ReactNode
    rightIcon?: ReactNode
    onPressLeftIcon?: () => void
    onPressRightIcon?: () => void
    required?: boolean
    containerClassName?: string
    inputWrapperClassName?: string
    inputClassName?: string
    labelClassName?: string
    errorClassName?: string
    leftSlotClassName?: string
    rightSlotClassName?: string
    containerStyle?: StyleProp<ViewStyle>
    inputWrapperStyle?: StyleProp<ViewStyle>
    inputStyle?: StyleProp<TextStyle>
    labelStyle?: StyleProp<TextStyle>
    errorStyle?: StyleProp<TextStyle>
    leftSlotStyle?: StyleProp<ViewStyle>
    rightSlotStyle?: StyleProp<ViewStyle>
}

const styles = StyleSheet.create({
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: proportionalVerticalScale(8),
    },
    labelText: {
        fontSize: proportionalScale(14),
        lineHeight: proportionalVerticalScale(20),
    },
    inputWrapper: {
        width: '100%',
        height: proportionalVerticalScale(48),
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: proportionalScale(12),
        paddingHorizontal: proportionalScale(12),
    },
    leftSlot: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    input: {
        flex: 1,
        minWidth: 0,
        height: '100%',
        fontSize: proportionalScale(16),
    },
    inputSingleLine: {
        paddingTop: 0,
        paddingBottom: 0,
        paddingVertical: 0,
        height: '100%',
        textAlignVertical: 'center',
        includeFontPadding: false,
    },
    inputMultiline: {
        minHeight: proportionalVerticalScale(96),
        paddingTop: proportionalVerticalScale(12),
        paddingBottom: proportionalVerticalScale(12),
        textAlignVertical: 'top',
    },
    rightSlot: {
        marginLeft: proportionalScale(8),
        alignItems: 'center',
        justifyContent: 'center',
    },
    errorText: {
        marginTop: proportionalVerticalScale(8),
        fontSize: proportionalScale(12),
        lineHeight: proportionalVerticalScale(18),
    },
})

const FormInput = ({
    label,
    error,
    leftIcon,
    rightIcon,
    onPressLeftIcon,
    onPressRightIcon,
    required = false,
    containerClassName = '',
    inputWrapperClassName = '',
    inputClassName = '',
    labelClassName = '',
    errorClassName = '',
    leftSlotClassName = '',
    rightSlotClassName = '',
    containerStyle,
    inputWrapperStyle,
    inputStyle,
    labelStyle,
    errorStyle,
    leftSlotStyle,
    rightSlotStyle,
    onFocus,
    onBlur,
    ...inputProps
}: FormInputProps) => {
    const [focused, setFocused] = useState(false)
    const isMultiline = !!inputProps.multiline
    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })

    const borderClassName = useMemo(() => {
        if (error) return 'border-red-500'
        if (focused) return 'border-[--color-text-green-deep]'
        return 'border-[--color-border-line]'
    }, [focused, error])

    const flattenedInputStyle = useMemo(
        () => (StyleSheet.flatten(inputStyle) as TextStyle | undefined) ?? {},
        [inputStyle],
    )

    const resolvedInputStyle = useMemo(() => {
        const {
            lineHeight,
            paddingTop,
            paddingBottom,
            paddingVertical,
            includeFontPadding,
            textAlignVertical,
            height,
            minHeight,
            ...restInputStyle
        } = flattenedInputStyle

        if (isMultiline) {
            return [
                styles.input,
                styles.inputMultiline,
                inputFontStyle,
                restInputStyle,
                lineHeight != null ? { lineHeight } : null,
                paddingTop != null ? { paddingTop } : null,
                paddingBottom != null ? { paddingBottom } : null,
                paddingVertical != null ? { paddingVertical } : null,
                textAlignVertical != null ? { textAlignVertical } : null,
                minHeight != null ? { minHeight } : null,
                height != null ? { height } : null,
            ]
        }

        return [
            styles.input,
            styles.inputSingleLine,
            inputFontStyle,
            restInputStyle,
            height != null ? { height } : null,
            Platform.OS === 'android' && includeFontPadding != null ? { includeFontPadding } : null,
        ]
    }, [flattenedInputStyle, inputFontStyle, isMultiline])

    return (
        <View className={containerClassName} style={containerStyle}>
            {label ? (
                <View style={styles.labelRow}>
                    <Text
                        style={[
                            styles.labelText,
                            { fontFamily: 'androidFontMedium', includeFontPadding: false },
                            labelStyle,
                        ]}
                        className={`font-medium text-[--color-text] ${labelClassName}`}
                    >
                        {label}
                    </Text>
                    {required ? <Text className="ml-1 text-red-500">*</Text> : null}
                </View>
            ) : null}

            <View
                style={[styles.inputWrapper, inputWrapperStyle]}
                className={`border bg-[--bg-color] ${borderClassName} ${inputWrapperClassName}`}
            >
                <View
                    className={leftSlotClassName}
                    style={[styles.leftSlot, leftSlotStyle]}
                >
                    {leftIcon ? (
                        onPressLeftIcon ? (
                            <Pressable onPress={onPressLeftIcon}>{leftIcon}</Pressable>
                        ) : (
                            leftIcon
                        )
                    ) : null}
                </View>

                <TextInput
                    {...inputProps}
                    onFocus={(e) => {
                        setFocused(true)
                        onFocus?.(e)
                    }}
                    onBlur={(e) => {
                        setFocused(false)
                        onBlur?.(e)
                    }}
                    style={resolvedInputStyle}
                    placeholderTextColor="#999999"
                    className={`text-[--color-text] ${inputClassName}`}
                />

                <View
                    className={rightSlotClassName}
                    style={[styles.rightSlot, rightSlotStyle]}
                >
                    {rightIcon ? (
                        onPressRightIcon ? (
                            <Pressable onPress={onPressRightIcon}>{rightIcon}</Pressable>
                        ) : (
                            rightIcon
                        )
                    ) : null}
                </View>
            </View>

            {error ? (
                <Text
                    className={`text-red-500 ${errorClassName}`}
                    style={[styles.errorText, errorStyle]}
                >
                    {error}
                </Text>
            ) : null}
        </View>
    )
}

export default FormInput
