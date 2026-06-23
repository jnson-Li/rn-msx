/**
 * 交易模式 Tab（空壳）
 */
import React from 'react'
import { ScrollView, Pressable, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import { TRADE_MODES } from '../constants/tradeModes'
import { ps } from '@/utils/size-matters'
export default function TradeModeTabs({ activeMode, onChange, modes = TRADE_MODES }) {
    const { t } = useTranslation()
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.scroll}
            contentContainerStyle={styles.container}
            className="border-b-[0.5px] border-[--color-border-header]"
        >
            {modes.map((item) => {
                const isActive = item.key === activeMode

                return (
                    <Pressable
                        key={item.key}
                        onPress={() => onChange?.(item.key)}
                        style={styles.tabItem}
                    >
                        <AppText
                            fontFamily={'medium'}
                            className={
                                isActive ? 'text-[--color-text]' : 'text-[--color-text-subtle]'
                            }
                            style={styles.tabText}
                        >
                            {t(item.labelKey)}
                        </AppText>
                    </Pressable>
                )
            })}
        </ScrollView>
    )
}

const styles = StyleSheet.create({
    scroll: {
        flexGrow: 0,
        flexShrink: 0,
    },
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
