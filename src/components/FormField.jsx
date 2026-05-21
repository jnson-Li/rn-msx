import { View, TextInput, Text, StyleSheet, TouchableOpacity } from 'react-native'
import { Controller } from 'react-hook-form'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'
import { useState } from 'react'
import { useAppFontStyle } from '@/components/AppText'
import { ps } from '@/utils/size-matters'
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
    const inputStyle = [
        styles.input,
        inputFontStyle,
        {
            borderColor: isFocused
                ? jsTheme[theme].colorText
                : error
                  ? jsTheme[theme].colorTextError
                  : jsTheme[theme].colorTextSubtleWeak,
            borderWidth: 1,
            fontSize: ps(14),
            backgroundColor: jsTheme[theme].bgColor,
            paddingRight: rightSlot ? slotWidth + 20 : 16, // 预留右侧插槽位置
            color: jsTheme[theme].colorText,
        },
        multiline && { minHeight: numberOfLines * 40 },
    ]
    return (
        <View style={styles.container}>
            {label && (
                <View style={styles.labelContainer}>
                    <Text style={[styles.labelText, { color: jsTheme[theme].colorText }]}>
                        {label}
                    </Text>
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
                    render={({ field: { onChange, onBlur: hookOnBlur, value } }) => (
                        <TextInput
                            style={inputStyle}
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
                            multiline={multiline}
                            numberOfLines={numberOfLines}
                        />
                    )}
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

            {error && (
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
