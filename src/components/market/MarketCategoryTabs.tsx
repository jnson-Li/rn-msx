import React from 'react'
import { Pressable, Text, View } from 'react-native'
import type { LocalizedMarketCategoryItem } from '@/types/market'

interface Props {
    value: string
    options: LocalizedMarketCategoryItem[]
    onChange: (value: string) => void
}

export default function MarketCategoryTabs({ value, options, onChange }: Props) {
    return (
        <View className="flex-row items-center my-4">
            {options.map((item) => {
                const active = item.key === value
                return (
                    <Pressable
                        key={item.key}
                        onPress={() => onChange(item.key)}
                        className={`mr-2 rounded-full px-4 py-2 ${
                            active ? 'bg-[--color-border-line]' : 'bg-transparent'
                        }`}
                    >
                        <Text
                            className={`text-[12px] ${
                                active
                                    ? 'font-medium text-[--color-text]'
                                    : 'text-[--color-text-subtle-weak]'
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
