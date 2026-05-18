import React, { memo } from 'react'
import { TextInput, View } from 'react-native'
import { Input } from '@/components/ui'
import Icon from '@/components/Icon'
import { scale } from '@/utils/size-matters'

const ContractPickerSearchBar = memo(function ContractPickerSearchBar({
    value,
    onChangeText,
    placeholder,
    themeColors,
}) {
    return (
        <View
            className="py-2 rounded-[18px]"
            style={{ backgroundColor: themeColors.colorBackgroundPrimary50 }}
        >
            <Input variant="outline" size="md" className="w-full border-0">
                <Icon size={scale(18)} className="ml-4 text-[--color-text]" icon="&#xe620;" />
                <TextInput
                    value={value}
                    onChangeText={onChangeText}
                    placeholder={placeholder}
                    placeholderTextColor={themeColors.colorTextSubtleWeak}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="search"
                    style={{
                        flex: 1,
                        height: '100%',
                        paddingHorizontal: 12,
                        paddingVertical: 0,
                        fontSize: 14,
                        color: themeColors.colorText,
                    }}
                />
            </Input>
        </View>
    )
})

export default ContractPickerSearchBar

