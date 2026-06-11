import React, { ReactNode, useEffect, useMemo, useState } from 'react'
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
import AppText, { FontFamily, useAppFontStyle } from '@/components/AppText'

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
    placeholderStyle?: StyleProp<TextStyle>
    labelStyle?: StyleProp<TextStyle>
    errorStyle?: StyleProp<TextStyle>
    leftSlotStyle?: StyleProp<ViewStyle>
    rightSlotStyle?: StyleProp<ViewStyle>
    placeholderClassName?: string
    placeholderFontFamily?: FontFamily
    placeholderUseFontForAllLanguages?: boolean
    borderColor?: string
    focusedBorderColor?: string
}

const getInputValue = (value?: string | null) => (value == null ? '' : String(value))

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
    inputContent: {
        flex: 1,
        minWidth: 0,
        height: '100%',
        position: 'relative',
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
    placeholderOverlay: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
    },
    placeholderOverlaySingleLine: {
        justifyContent: 'center',
    },
    placeholderOverlayMultiline: {
        justifyContent: 'flex-start',
        paddingTop: proportionalVerticalScale(12),
        paddingBottom: proportionalVerticalScale(12),
    },
    placeholderText: {
        includeFontPadding: false,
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
    placeholderStyle,
    labelStyle,
    errorStyle,
    leftSlotStyle,
    rightSlotStyle,
    placeholder = '',
    placeholderTextColor = '#999999',
    placeholderClassName = 'pl-2',
    placeholderFontFamily = 'regular',
    placeholderUseFontForAllLanguages = true,
    borderColor,
    focusedBorderColor,
    value,
    defaultValue,
    onChangeText,
    onFocus,
    onBlur,
    ...inputProps
}: FormInputProps) => {
    const [focused, setFocused] = useState(false)
    const [inputValue, setInputValue] = useState(getInputValue(value ?? defaultValue))
    const isMultiline = !!inputProps.multiline
    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })
    const placeholderFontStyle = useAppFontStyle({
        fontFamily: placeholderFontFamily,
    })

    useEffect(() => {
        setInputValue(getInputValue(value ?? defaultValue))
    }, [defaultValue, value])

    const useCustomBorder = borderColor != null || focusedBorderColor != null

    const borderClassName = useMemo(() => {
        if (error) return 'border-red-500'
        if (useCustomBorder) return 'border'
        if (focused) return 'border-[--color-text-green-deep]'
        return 'border-[--color-border-header2]'
    }, [focused, error, useCustomBorder])

    const resolvedWrapperBorderStyle = useMemo(() => {
        if (error || !useCustomBorder) return null
        return {
            borderColor: focused ? (focusedBorderColor ?? borderColor) : borderColor,
        }
    }, [error, useCustomBorder, focused, focusedBorderColor, borderColor])

    const flattenedInputStyle = useMemo(
        () => (StyleSheet.flatten(inputStyle) as TextStyle | undefined) ?? {},
        [inputStyle],
    )
    const flattenedPlaceholderStyle = useMemo(
        () => (StyleSheet.flatten(placeholderStyle) as TextStyle | undefined) ?? {},
        [placeholderStyle],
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

    const resolvedPlaceholderContainerStyle = useMemo(() => {
        const { paddingTop, paddingBottom, paddingVertical } = flattenedInputStyle

        return [
            styles.placeholderOverlay,
            isMultiline ? styles.placeholderOverlayMultiline : styles.placeholderOverlaySingleLine,
            paddingTop != null ? { paddingTop } : null,
            paddingBottom != null ? { paddingBottom } : null,
            paddingVertical != null ? { paddingVertical } : null,
        ]
    }, [flattenedInputStyle, isMultiline])

    const resolvedPlaceholderTextStyle = useMemo(() => {
        const {
            fontSize,
            lineHeight,
            letterSpacing,
            textAlign,
            fontStyle,
            fontWeight,
            textTransform,
            includeFontPadding,
        } = flattenedInputStyle

        return [
            styles.placeholderText,
            fontSize != null ? { fontSize } : null,
            lineHeight != null ? { lineHeight } : null,
            letterSpacing != null ? { letterSpacing } : null,
            textAlign != null ? { textAlign } : null,
            fontStyle != null ? { fontStyle } : null,
            fontWeight != null ? { fontWeight } : null,
            textTransform != null ? { textTransform } : null,
            Platform.OS === 'android' && includeFontPadding != null ? { includeFontPadding } : null,
            placeholderFontStyle,
            { color: placeholderTextColor },
            flattenedPlaceholderStyle,
        ]
    }, [flattenedInputStyle, flattenedPlaceholderStyle, placeholderFontStyle, placeholderTextColor])

    const currentInputValue = value != null ? getInputValue(value) : inputValue
    const shouldShowPlaceholder = !currentInputValue && !!placeholder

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
                style={[styles.inputWrapper, inputWrapperStyle, resolvedWrapperBorderStyle]}
                className={`border bg-[--bg-color] ${borderClassName} ${inputWrapperClassName}`}
            >
                <View className={leftSlotClassName} style={[styles.leftSlot, leftSlotStyle]}>
                    {leftIcon ? (
                        onPressLeftIcon ? (
                            <Pressable onPress={onPressLeftIcon}>{leftIcon}</Pressable>
                        ) : (
                            leftIcon
                        )
                    ) : null}
                </View>

                <View style={styles.inputContent}>
                    {shouldShowPlaceholder ? (
                        <View pointerEvents="none" style={resolvedPlaceholderContainerStyle}>
                            <AppText
                                className={placeholderClassName}
                                style={resolvedPlaceholderTextStyle}
                                fontFamily={placeholderFontFamily}
                                numberOfLines={isMultiline ? undefined : 1}
                            >
                                {placeholder}
                            </AppText>
                        </View>
                    ) : null}

                    <TextInput
                        {...inputProps}
                        value={value}
                        defaultValue={defaultValue}
                        onChangeText={(text) => {
                            setInputValue(text)
                            onChangeText?.(text)
                        }}
                        onFocus={(e) => {
                            setFocused(true)
                            onFocus?.(e)
                        }}
                        onBlur={(e) => {
                            setFocused(false)
                            onBlur?.(e)
                        }}
                        style={resolvedInputStyle}
                        placeholder=""
                        placeholderTextColor={placeholderTextColor}
                        className={`text-[--color-text] ${inputClassName}`}
                    />
                </View>

                <View className={rightSlotClassName} style={[styles.rightSlot, rightSlotStyle]}>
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
