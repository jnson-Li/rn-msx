import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { Platform, View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import { useAppFontStyle } from '@/components/AppText'

import { HStack, VStack, Input, InputField } from '@/components/ui'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    container: {
        height: proportionalVerticalScale(50),
        marginTop: proportionalVerticalScale(16),
        borderRadius: proportionalScale(12),
        paddingHorizontal: proportionalScale(16),
    },
    collapsedLabel: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(20),
        includeFontPadding: false,
    },
    floatingLabel: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalVerticalScale(16),
        includeFontPadding: false,
    },
    input: {
        width: 'auto',
        borderWidth: 0,
        borderRadius: 0,
        backgroundColor: 'transparent',
    },
    inputField: {
        fontSize: proportionalFontScale(14),
        includeFontPadding: false,
    },
})

function FloatingTextInput(
    {
        value,
        onChangeText,
        label = '价格',
        inputHeight = 26,
        rightElement,
        className,
        containerStyle,
        labelStyle,
        inputFieldProps,
    },
    ref,
) {
    const [isFocused, setIsFocused] = useState(false)
    const inputRef = useRef(null)

    useImperativeHandle(ref, () => ({
        focus: () => {
            setIsFocused(true)
            requestAnimationFrame(() => {
                inputRef.current?.focus?.()
            })
        },
    }))
    const hasValue = value != null && value !== ''
    const showExpanded = isFocused || hasValue
    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })
    // 仅 Android：矮输入框内文字易相对光标偏上
    const androidInputAlignStyle =
        Platform.OS === 'android'
            ? [
                  {
                      textAlignVertical: 'center',
                      lineHeight: proportionalVerticalScale(
                          Math.max(inputHeight, proportionalFontScale(14) + 2),
                      ),
                      paddingVertical: 0,
                  },
              ]
            : []

    return (
        <HStack
            className={`items-center bg-[--color-background-primary100] shrink-0 border border-transparent ${isFocused ? 'border-[--color-text]' : ''} ${className}`}
            style={[styles.container, containerStyle]}
        >
            <View className="self-stretch flex-1">
                {!showExpanded ? (
                    <TouchableOpacity
                        onPress={() => {
                            setIsFocused(true)
                        }}
                        className="items-start justify-center flex-1"
                    >
                        <Text
                            className="text-[--color-text-subtle]"
                            style={[styles.collapsedLabel, labelStyle]}
                        >
                            {label}
                        </Text>
                    </TouchableOpacity>
                ) : (
                    <VStack className="justify-center flex-1">
                        <Text className="text-[--color-text-subtle]" style={styles.floatingLabel}>
                            {label}
                        </Text>
                        <Input
                            style={[
                                styles.input,
                                { height: proportionalVerticalScale(inputHeight) },
                            ]}
                            variant="outline"
                            size="md"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            onBlur={() => {
                                setIsFocused(false)
                            }}
                            onFocus={() => {
                                setIsFocused(true)
                            }}
                        >
                            <InputField
                                ref={inputRef}
                                autoFocus={isFocused}
                                className="text-[--color-text] px-0"
                                style={[
                                    styles.inputField,
                                    inputFontStyle,
                                    ...androidInputAlignStyle,
                                ]}
                                placeholderTextColor="#afafaf"
                                placeholder="0.0"
                                keyboardType="numeric"
                                onChangeText={onChangeText}
                                value={value}
                                {...inputFieldProps}
                            />
                        </Input>
                    </VStack>
                )}
            </View>
            {rightElement && rightElement}
        </HStack>
    )
}

export default forwardRef(FloatingTextInput)
