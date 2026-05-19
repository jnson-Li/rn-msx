import React, { memo, useMemo } from 'react'
import { Platform, TextInput, View } from 'react-native'
import { Input } from '@/components/ui'
import Icon from '@/components/Icon'
import { scale } from '@/utils/size-matters'

/** @typedef {'sm' | 'md' | 'lg' | 'xl'} ContractPickerSearchBarSize */

const ContractPickerSearchBar = memo(function ContractPickerSearchBar({
    value,
    onChangeText,
    placeholder,
    themeColors,
    /** 固定总高度（px），传入后自动垂直居中图标与文字 */
    height,
    /** Input 预设高度：sm=h-9, md=h-10, lg=h-11, xl=h-12 */
    inputSize = 'sm',
    containerStyle,
    containerClassName = 'py-2 rounded-full',
    inputClassName = 'w-full border-0',
    inputStyle,
    iconSize = scale(18),
}) {
    const hasFixedHeight = height != null

    const resolvedInputClassName = useMemo(() => {
        const classes = [inputClassName, 'items-center']

        if (hasFixedHeight) {
            classes.push('!h-full min-h-0 flex-1 border-0')
        }

        return classes.join(' ')
    }, [hasFixedHeight, inputClassName])

    const resolvedTextInputStyle = useMemo(
        () => ({
            flex: 1,
            height: hasFixedHeight ? height : '100%',
            marginLeft: hasFixedHeight ? scale(8) : 0,
            paddingHorizontal: hasFixedHeight ? 0 : 12,
            paddingVertical: 0,
            margin: 0,
            fontSize: scale(14),
            lineHeight: scale(18),
            color: themeColors.colorText,
            textAlignVertical: 'center',
            ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
        }),
        [hasFixedHeight, height, themeColors.colorText],
    )

    return (
        <View
            className={containerClassName}
            style={[
                { backgroundColor: themeColors.colorBackgroundPrimary50 },
                hasFixedHeight
                    ? {
                          height,
                          paddingVertical: 0,
                          justifyContent: 'center',
                      }
                    : null,
                containerStyle,
            ]}
        >
            <Input
                variant="outline"
                size={inputSize}
                className={resolvedInputClassName}
                style={hasFixedHeight ? { flex: 1, height: '100%' } : undefined}
            >
                <Icon
                    size={iconSize}
                    className={hasFixedHeight ? 'ml-3 text-[--color-text]' : 'ml-4 text-[--color-text]'}
                    icon="&#xe620;"
                />
                <TextInput
                    value={value}
                    onChangeText={onChangeText}
                    placeholder={placeholder}
                    placeholderTextColor={themeColors.colorTextSubtleWeak}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="search"
                    style={[resolvedTextInputStyle, inputStyle]}
                />
            </Input>
        </View>
    )
})

export default ContractPickerSearchBar
