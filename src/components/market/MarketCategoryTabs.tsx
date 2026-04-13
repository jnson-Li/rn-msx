import React from 'react'
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native'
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
    onInteractionChange?: (interacting: boolean) => void
}

const styles = StyleSheet.create({
    container: {
        flexGrow: 0,
        flexShrink: 0,
        marginTop: proportionalVerticalScale(12),
        marginBottom: proportionalVerticalScale(14),
    },
    contentContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(8),
    },
    tab: {
        borderRadius: proportionalScale(999),
        paddingHorizontal: proportionalScale(10),
        paddingVertical: proportionalVerticalScale(6),
    },
    label: {
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalFontScale(18),
    },
})

export default function MarketCategoryTabs({
    value,
    options,
    onChange,
    onInteractionChange,
}: Props) {
    return (
        <ScrollView
            horizontal
            bounces={false}
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            style={styles.container}
            contentContainerStyle={styles.contentContainer}
            onTouchStart={() => onInteractionChange?.(true)}
            onTouchEnd={() => onInteractionChange?.(false)}
            onTouchCancel={() => onInteractionChange?.(false)}
        >
            {options.map((item) => {
                const active = item.key === value
                return (
                    <Pressable
                        key={item.key}
                        onPress={() => onChange(item.key)}
                        style={styles.tab}
                        className={`${active ? 'bg-[--color-border-line]' : 'bg-transparent'}`}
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
        </ScrollView>
    )
}
