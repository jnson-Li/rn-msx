import { View, TextInput, Text, StyleSheet } from 'react-native'
import { Controller } from 'react-hook-form'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'
import { useState } from 'react'
import { useAppFontStyle } from '@/components/AppText'
import { ps } from '@/utils/size-matters'

function splitHighlightEnds(value, ends) {
    if (!value || !ends || value.length <= ends * 2) {
        return null
    }
    return {
        prefix: value.slice(0, ends),
        middle: value.slice(ends, -ends),
        suffix: value.slice(-ends),
    }
}

// FormField 组件
export default function FormField({
    className,
    label,
    name,
    control,
    rules = {},
    placeholder = '',
    secureTextEntry = false,
    keyboardType = 'default',
    readOnly = false,
    editable = true,
    multiline = false,
    numberOfLines = 1,
    errors = {},
    focusedField,
    onFocus,
    onBlur,
    required = false,
    rightSlot,
    formatValue,
    /** 失焦时高亮首尾各 N 位（品牌色） */
    highlightEnds,
    /** 仅保留错误态边框，不渲染底部错误文案 */
    hideErrorMessage = false,
}) {
    const { theme } = useSelector((state) => state.user)
    // 状态：右侧插槽的宽度
    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })
    const [slotWidth, setSlotWidth] = useState(0)
    const error = errors[name]
    const isFocused = focusedField === name
    const brandColor = theme === 'light' ? jsTheme[theme].colorTextGreenDeep : jsTheme[theme].colorBgGreenRh
    const textColor = jsTheme[theme].colorText
    const paddingRight = rightSlot ? slotWidth + 20 : 16
    // 地址高亮需要展示完整首尾，强制换行避免单行裁切导致尾部高亮错位
    const shouldMultiline = multiline || !!highlightEnds
    const inputStyle = [
        styles.input,
        inputFontStyle,
        {
            borderColor: isFocused
                ? textColor
                : error
                  ? jsTheme[theme].colorTextError
                  : jsTheme[theme].colorTextSubtleWeak,
            borderWidth: 1,
            fontSize: ps(14),
            backgroundColor: jsTheme[theme].bgColor,
            paddingRight, // 预留右侧插槽位置
            color: textColor,
        },
        multiline && { minHeight: numberOfLines * 40 },
    ]
    return (
        <View style={styles.container}>
            {label && (
                <View style={styles.labelContainer}>
                    <Text style={[styles.labelText, { color: textColor }]}>{label}</Text>
                    {required && (
                        <Text
                            style={[styles.requiredIcon, { color: jsTheme[theme].colorTextError }]}
                        >
                            *
                        </Text>
                    )}
                </View>
            )}
            <View className="relative">
                <Controller
                    name={name}
                    control={control}
                    rules={rules}
                    render={({ field: { onChange, onBlur: hookOnBlur, value } }) => {
                        const highlightParts =
                            !isFocused && highlightEnds
                                ? splitHighlightEnds(value, highlightEnds)
                                : null
                        const showHighlight = !!highlightParts

                        return (
                            <>
                                <TextInput
                                    style={[
                                        inputStyle,
                                        showHighlight && { color: 'transparent' },
                                    ]}
                                    placeholder={placeholder}
                                    placeholderTextColor={jsTheme[theme].colorTextSubtle}
                                    value={value}
                                    onChangeText={(text) =>
                                        onChange(formatValue ? formatValue(text, value) : text)
                                    }
                                    onFocus={() => onFocus?.(name)}
                                    onBlur={() => {
                                        hookOnBlur()
                                        onBlur?.(name)
                                    }}
                                    readOnly={readOnly}
                                    secureTextEntry={secureTextEntry}
                                    keyboardType={keyboardType}
                                    editable={editable}
                                    multiline={shouldMultiline}
                                    numberOfLines={
                                        shouldMultiline ? Math.max(numberOfLines, 2) : numberOfLines
                                    }
                                    autoCorrect={false}
                                    autoCapitalize="none"
                                />
                                {showHighlight && (
                                    <Text
                                        pointerEvents="none"
                                        style={[
                                            styles.highlightOverlay,
                                            inputFontStyle,
                                            {
                                                fontSize: ps(14),
                                                color: textColor,
                                                paddingRight,
                                            },
                                        ]}
                                    >
                                        <Text style={{ color: brandColor }}>
                                            {highlightParts.prefix}
                                        </Text>
                                        <Text style={{ color: textColor }}>
                                            {highlightParts.middle}
                                        </Text>
                                        <Text style={{ color: brandColor }}>
                                            {highlightParts.suffix}
                                        </Text>
                                    </Text>
                                )}
                            </>
                        )
                    }}
                />
                {rightSlot && (
                    <View
                        style={styles.slotContainer}
                        onLayout={(event) => {
                            const { width } = event.nativeEvent.layout
                            setSlotWidth(width)
                        }}
                    >
                        {rightSlot}
                    </View>
                )}
            </View>

            {error && !hideErrorMessage && (
                <Text style={[styles.errorText, { color: jsTheme[theme].colorTextError }]}>
                    {error.message || error}
                </Text>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        marginBottom: 16,
    },
    labelContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    label: {
        fontSize: 12,
        fontWeight: '400',
    },
    requiredIcon: {
        marginLeft: 4,
        fontSize: 14,
    },
    input: {
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 16,
    },
    highlightOverlay: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    slotContainer: {
        position: 'absolute',
        right: 12,
        top: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',
        paddingHorizontal: 4,
    },
    errorText: {
        marginTop: 8,
        fontSize: 12,
        fontWeight: '400',
    },
})
