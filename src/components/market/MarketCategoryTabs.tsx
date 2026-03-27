import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { LocalizedMarketCategoryItem } from '@/types/market'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

interface Props {
    value: string
    options: LocalizedMarketCategoryItem[]
    onChange: (value: string) => void
}

const styles = StyleSheet.create({
    container: {
        marginVertical: proportionalVerticalScale(18),
    },
    tab: {
        marginRight: proportionalScale(6),
        borderRadius: proportionalScale(999),
        paddingHorizontal: proportionalScale(14),
        paddingVertical: proportionalVerticalScale(9),
    },
    label: {
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalFontScale(18),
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
