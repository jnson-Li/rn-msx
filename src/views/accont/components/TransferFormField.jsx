import React, { useState } from 'react'
import { View, TextInput, StyleSheet, Pressable } from 'react-native'
import { Controller } from 'react-hook-form'
import { useSelector } from 'react-redux'
import AppText, { useAppFontStyle } from '@/components/AppText'
import { CloseIcon } from '@/assets/icon'
import { jsTheme } from '@/theme/jstheme'
import { proportStyles } from '@/styles/proportStyles'
import { ps } from '@/utils/size-matters'

/**
 * 内部转账专用输入：填充底、默认无框、focus 有框、可清空
 */
export default function TransferFormField({
    label,
    name,
    control,
    rules = {},
    placeholder = '',
    keyboardType = 'default',
    errors = {},
    focusedField,
    onFocus,
    onBlur,
    onValueChange,
    rightSlot,
    formatValue,
    showClear = false,
    multiline = false,
    numberOfLines = 1,
    maxLength,
    showCount = false,
}) {
    const { theme } = useSelector((state) => state.user)
    const palette = jsTheme[theme]
    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })
    const [slotWidth, setSlotWidth] = useState(0)
    const error = errors[name]
    const isFocused = focusedField === name

    return (
        <View style={styles.container}>
            {!!label && (
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] font-[500]"
                    style={[proportStyles.fs14, proportStyles.mb10]}
                >
                    {label}
                </AppText>
            )}

            <Controller
                name={name}
                control={control}
                rules={rules}
                render={({ field: { onChange, onBlur: hookOnBlur, value } }) => {
                    const hasValue = String(value || '').length > 0
                    const count = String(value || '').length
                    const clearBtnWidth = showClear && hasValue ? ps(28) : 0
                    const rightPad = (rightSlot ? slotWidth + ps(12) : 0) + clearBtnWidth + ps(16)

                    return (
                        <View
                            style={[
                                styles.inputWrap,
                                {
                                    borderColor: error
                                        ? palette.colorTextError
                                        : isFocused
                                          ? palette.colorText
                                          : 'transparent',
                                    backgroundColor: palette.colorBgRh,
                                },
                            ]}
                        >
                            <TextInput
                                style={[
                                    styles.input,
                                    inputFontStyle,
                                    {
                                        color: palette.colorText,
                                        paddingRight: rightPad,
                                        // 单行固定高度，避免不同语言 placeholder 的字体回退导致高度不一致
                                        height: multiline ? undefined : ps(44),
                                        minHeight: multiline ? ps(96) : undefined,
                                        textAlignVertical: multiline ? 'top' : 'center',
                                        paddingTop: multiline ? ps(12) : 0,
                                        paddingBottom: multiline
                                            ? showCount
                                                ? ps(28)
                                                : ps(12)
                                            : 0,
                                    },
                                ]}
                                placeholder={placeholder}
                                placeholderTextColor={palette.colorTextSubtle}
                                value={value}
                                onChangeText={(text) => {
                                    let next = formatValue ? formatValue(text, value) : text
                                    if (typeof maxLength === 'number') {
                                        next = String(next || '').slice(0, maxLength)
                                    }
                                    onChange(next)
                                    onValueChange?.(next)
                                }}
                                onFocus={() => onFocus?.(name)}
                                onBlur={() => {
                                    hookOnBlur()
                                    onBlur?.(name)
                                }}
                                keyboardType={keyboardType}
                                multiline={multiline}
                                numberOfLines={numberOfLines}
                                maxLength={maxLength}
                            />

                            <View style={styles.rightArea} pointerEvents="box-none">
                                {showClear && hasValue && (
                                    <Pressable
                                        hitSlop={8}
                                        onPress={() => {
                                            onChange('')
                                            onValueChange?.('')
                                        }}
                                        style={styles.clearBtn}
                                    >
                                        <CloseIcon size={ps(16)} />
                                    </Pressable>
                                )}
                                {rightSlot && (
                                    <View
                                        onLayout={(event) => {
                                            const { width } = event.nativeEvent.layout
                                            setSlotWidth(width)
                                        }}
                                        style={styles.slot}
                                    >
                                        {rightSlot}
                                    </View>
                                )}
                            </View>

                            {showCount && typeof maxLength === 'number' && (
                                <AppText
                                    fontFamily="regular"
                                    className="text-[--color-text-subtle] font-[400]"
                                    style={styles.counter}
                                    useFontForAllLanguages
                                >
                                    <AppText
                                        fontFamily="regular"
                                        className={
                                            count > 0
                                                ? 'text-[--color-text] font-[400]'
                                                : 'text-[--color-text-subtle] font-[400]'
                                        }
                                        style={styles.counterNum}
                                        useFontForAllLanguages
                                    >
                                        {count}
                                    </AppText>
                                    /{maxLength}
                                </AppText>
                            )}
                        </View>
                    )
                }}
            />

            {!!error && (
                <AppText
                    fontFamily="regular"
                    className="text-[--color-text-error] font-[400]"
                    style={[proportStyles.fs12, proportStyles.mt8]}
                >
                    {error.message || error}
                </AppText>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        marginBottom: ps(16),
    },
    inputWrap: {
        position: 'relative',
        borderWidth: 1,
        borderRadius: ps(8),
    },
    input: {
        paddingHorizontal: ps(16),
        fontSize: ps(14),
        backgroundColor: 'transparent',
        includeFontPadding: false,
    },
    rightArea: {
        position: 'absolute',
        right: ps(12),
        top: 0,
        bottom: 0,
        flexDirection: 'row',
        alignItems: 'center',
    },
    clearBtn: {
        marginRight: ps(4),
        justifyContent: 'center',
        alignItems: 'center',
    },
    slot: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    counter: {
        position: 'absolute',
        right: ps(12),
        bottom: ps(8),
        fontSize: ps(12),
    },
    counterNum: {
        fontSize: ps(12),
    },
})
