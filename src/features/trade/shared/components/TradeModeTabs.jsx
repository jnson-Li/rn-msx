/**
 * 交易模式 Tab（空壳）
 */
import React from 'react'
import { View, Pressable, StyleSheet } from 'react-native'
import AppText from '@/components/AppText'
import { TRADE_MODES } from '../constants/tradeModes'
import { ps } from '@/utils/size-matters'
export default function TradeModeTabs({ activeMode, onChange }) {
    return (
        <View style={styles.container} className="border-b border-[--color-border-line]">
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
        paddingHorizontal: ps(16),
        gap: ps(24),
        // backgroundColor: 'red',
    },
    tabItem: {
        // paddingVertical: 4,
        height: ps(44),
    },
    tabText: {
        fontSize: ps(18),
        lineHeight: ps(44),
    },
})
