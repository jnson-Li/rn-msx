/**
 * 交易模式 Tab（空壳）
 */
import React from 'react'
import { View, Pressable, StyleSheet } from 'react-native'
import AppText from '@/components/AppText'
import { TRADE_MODES } from '../constants/tradeModes'

export default function TradeModeTabs({ activeMode, onChange }) {
    return (
        <View style={styles.container}>
            {TRADE_MODES.map((item) => {
                const isActive = item.key === activeMode

                return (
                    <Pressable
                        key={item.key}
                        onPress={() => onChange?.(item.key)}
                        style={styles.tabItem}
                    >
                        <AppText
                            fontFamily={isActive ? 'medium' : 'regular'}
                            className={
                                isActive ? 'text-[--color-text]' : 'text-[--color-text-subtle]'
                            }
                            style={styles.tabText}
                        >
                            {item.label}
                        </AppText>
                    </Pressable>
                )
            })}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 8,
        gap: 20,
    },
    tabItem: {
        paddingVertical: 4,
    },
    tabText: {
        fontSize: 18,
        lineHeight: 24,
    },
})
