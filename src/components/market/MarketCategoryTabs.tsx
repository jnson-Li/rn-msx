import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { LocalizedMarketCategoryItem } from '@/types/market'
import { moderateScale, scale, verticalScale } from '@/utils/size-matters'

interface Props {
    value: string
    options: LocalizedMarketCategoryItem[]
    onChange: (value: string) => void
}

const styles = StyleSheet.create({
    container: {
        marginVertical: verticalScale(16),
    },
    tab: {
        marginRight: scale(4),
        borderRadius: scale(999),
        paddingHorizontal: scale(12),
        paddingVertical: verticalScale(8),
    },
    label: {
        fontSize: Math.max(12, moderateScale(12, 0.25)),
        lineHeight: Math.max(16, moderateScale(16, 0.2)),
    },
})

export default function MarketCategoryTabs({ value, options, onChange }: Props) {
    return (
        <View className="flex-row items-center" style={styles.container}>
            {options.map((item) => {
                const active = item.key === value
                return (
                    <Pressable
                        key={item.key}
                        onPress={() => onChange(item.key)}
                        style={styles.tab}
                        className={`${
                            active ? 'bg-[--color-border-line]' : 'bg-transparent'
                        }`}
                    >
                        <Text
                            style={styles.label}
                            className={`${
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
