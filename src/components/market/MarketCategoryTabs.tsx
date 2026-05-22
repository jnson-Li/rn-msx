import React from 'react'
import { Pressable, ScrollView, StyleSheet } from 'react-native'
import type { LocalizedMarketCategoryItem } from '@/types/market'
import AppText from '@/components/AppText'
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
        paddingLeft: proportionalScale(16),
        gap: proportionalScale(8),
    },
    tab: {
        borderRadius: proportionalScale(999),
        paddingHorizontal: proportionalScale(10),
        paddingVertical: proportionalVerticalScale(6),
    },
    label: {
        fontSize: proportionalFontScale(12),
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
            onScrollBeginDrag={() => onInteractionChange?.(true)}
            onScrollEndDrag={() => onInteractionChange?.(false)}
            onMomentumScrollEnd={() => onInteractionChange?.(false)}
        >
            {options.map((item) => {
                const active = item.key === value
                return (
                    <Pressable
                        key={item.key}
                        onPress={() => onChange(item.key)}
                        style={styles.tab}
                        className={`${active ? 'bg-[--color-border-header2]' : 'bg-transparent'}`}
                    >
                        <AppText
                            style={styles.label}
                            className={`font-medium ${
                                active ? 'text-[--color-text]' : 'text-[--color-text-subtle-weak]'
                            }`}
                            fontFamily="medium"
                        >
                            {item.label}
                        </AppText>
                    </Pressable>
                )
            })}
        </ScrollView>
    )
}
