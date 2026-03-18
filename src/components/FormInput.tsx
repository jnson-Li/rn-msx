import React, { ReactNode, useMemo, useState } from 'react'
import { Text, TextInput, TextInputProps, View, Pressable } from 'react-native'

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
}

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
    onFocus,
    onBlur,
    ...inputProps
}: FormInputProps) => {
    const [focused, setFocused] = useState(false)

    const borderClassName = useMemo(() => {
        if (error) return 'border-red-500'
        if (focused) return 'border-[--color-text-green-deep]'
        return 'border-[--color-border-line]'
    }, [focused, error])

    return (
        <View className={containerClassName}>
            {label ? (
                <View className="flex-row items-center mb-2">
                    <Text
                        style={{ fontFamily: 'androidFontMedium', includeFontPadding: false }}
                        className={`text-[14px] font-medium text-[--color-text] ${labelClassName}`}
                    >
                        {label}
                    </Text>
                    {required ? <Text className="ml-1 text-red-500">*</Text> : null}
                </View>
            ) : null}

            <View
                className={`min-h-12 w-full flex-row items-center rounded-xl border bg-[--bg-color] px-3 ${borderClassName} ${inputWrapperClassName}`}
            >
                <View className={` items-center justify-center ${leftSlotClassName}`}>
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
                    placeholderTextColor="#999999"
                    className={`flex-1 py-0 text-[16px] text-[--color-text] ${inputClassName}`}
                />

                <View className={`ml-2 items-center justify-end ${rightSlotClassName}`}>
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
                <Text className={`mt-2 text-[12px] text-red-500 ${errorClassName}`}>{error}</Text>
            ) : null}
        </View>
    )
}

export default FormInput
