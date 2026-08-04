import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import AppText from '@/components/AppText'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'

export default function TradeBottomTabs({
    tabs,
    activeKey,
    onChange,
    renderContent,
    rightAction,
    belowTabs,
    // 为 true 时各 tab 内容常挂载、仅隐藏非激活项，避免切回时列表 remount 把数量闪成 0
    keepMounted = false,
}) {
    const activeTab = tabs.find((item) => item.key === activeKey) || tabs[0]

    return (
        <View style={styles.container} className="border-t-[0.5px] border-[--color-border-line]">
            <View style={styles.header}>
                <View style={styles.tabList}>
                    {tabs.map((item) => {
                        const isActive = item.key === activeTab?.key

                        return (
                            <Pressable
                                key={item.key}
                                onPress={() => onChange?.(item.key)}
                                style={styles.tabItem}
                            >
                                <AppText
                                    className={
                                        isActive
                                            ? 'text-[--color-text]'
                                            : 'text-[--color-text-subtle]'
                                    }
                                    style={styles.tabText}
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    {item.label}
                                </AppText>
                            </Pressable>
                        )
                    })}
                </View>

                {rightAction ? <View style={styles.rightAction}>{rightAction}</View> : null}
            </View>

            {belowTabs ? <View style={styles.belowTabs}>{belowTabs}</View> : null}

            <View style={styles.content}>
                {keepMounted
                    ? tabs.map((item) => {
                          const isActive = item.key === activeTab?.key
                          return (
                              <View
                                  key={item.key}
                                  style={isActive ? undefined : styles.hiddenTab}
                                  pointerEvents={isActive ? 'auto' : 'none'}
                              >
                                  {renderContent?.(item.key)}
                              </View>
                          )
                      })
                    : renderContent?.(activeTab?.key)}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        marginTop: proportionalScale(20),
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: proportionalScale(16),
        paddingTop: proportionalScale(20),
        paddingBottom: proportionalScale(20),
    },
    tabList: {
        flexDirection: 'row',
        gap: proportionalScale(24),
    },
    // tabItem: {
    //     paddingBottom: proportionalScale(6),
    // },
    tabText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
        includeFontPadding: false,
    },
    rightAction: {
        minWidth: proportionalScale(24),
        alignItems: 'flex-end',
    },
    belowTabs: {
        paddingHorizontal: proportionalScale(16),
        paddingBottom: proportionalScale(20),
    },
    content: {
        minHeight: proportionalScale(300),
    },
    hiddenTab: {
        display: 'none',
    },
})
