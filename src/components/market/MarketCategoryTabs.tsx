import React from 'react'
import { Pressable, Text, View } from 'react-native'
import type { MarketCategoryItem } from '@/types/market'

interface Props {
    value: string
    options: MarketCategoryItem[]
    onChange: (value: string) => void
}

export default function MarketCategoryTabs({ value, options, onChange }: Props) {
    return (
        <View className="flex-row items-center mb-4">
            {options.map((item) => {
                const active = item.key === value
                return (
                    <Pressable
                        key={item.key}
                        onPress={() => onChange(item.key)}
                        className={`mr-2 rounded-full px-4 py-2 ${
                            active ? 'bg-[#1C1C1E]' : 'bg-transparent'
                        }`}
                    >
                        <Text
                            className={`text-[12px] ${
                                active ? 'font-medium text-white' : 'text-[#6E6E73]'
                            }`}
                        >
                            {item.label}
                        </Text>
                    </Pressable>
                )
            })}
        </View>
    )
}
