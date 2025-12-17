import React, { useEffect, useState, useRef } from 'react'
import { TextInput, View, Text, StyleSheet, TouchableOpacity } from 'react-native'

import { HStack, VStack, Input, InputField, InputSlot } from '@/components/ui'

function FloatingTextInput({
    value,
    onChangeText,
    label = '价格',
    inputHeight = 26, // 输入框显示时的高度
    rightElement,
}) {
    const [isFocused, setIsFocused] = useState(false)

    return (
        <HStack
            className={`items-center h-14 mt-4 rounded-xl bg-[--color-background-primary100] flex-1 px-4 ${isFocused ? 'border-[--color-text] border' : ''}`}
        >
            <View className="flex-1">
                {!isFocused ? (
                    <TouchableOpacity
                        onPress={() => {
                            setIsFocused(true)
                        }}
                        className="items-start justify-center flex-1"
                    >
                        <Text className="text-[--color-text-subtle] text-[16px]">{label}</Text>
                    </TouchableOpacity>
                ) : (
                    <VStack className="">
                        <Text className="text-[--color-text-subtle] text-[12px]">{label}</Text>
                        <Input
                            className=" w-auto h-7 border-0 bg-[transparent] "
                            variant="outline"
                            size="md"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            onBlur={() => {
                                if (value == '') setIsFocused(false)
                            }}
                        >
                            <InputField
                                autoFocus={isFocused}
                                className="text-[--color-text] px-0 text-[14px]"
                                placeholderTextColor="#afafaf"
                                placeholder="0.0"
                                keyboardType="numeric"
                                onChangeText={onChangeText}
                                value={value}
                            />
                        </Input>
                    </VStack>
                )}
            </View>
            {rightElement && rightElement}
        </HStack>
    )
}

export default FloatingTextInput
