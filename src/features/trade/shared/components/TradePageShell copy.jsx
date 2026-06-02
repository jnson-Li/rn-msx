import React, { useCallback, useMemo, useState } from 'react'
import { LayoutAnimation, Platform, ScrollView, StyleSheet, UIManager, View } from 'react-native'
import { ps } from '@/utils/size-matters'

const DEFAULT_TABS_HEIGHT = ps(44) + StyleSheet.hairlineWidth

if (Platform.OS === 'android') {
    UIManager.setLayoutAnimationEnabledExperimental?.(true)
}

export default function TradePageShell({ modeTabs, symbolHeader, content, bottomArea }) {
    const [isHeaderStuck, setIsHeaderStuck] = useState(false)
    const [tabsHeight, setTabsHeight] = useState(DEFAULT_TABS_HEIGHT)
    const [headerHeight, setHeaderHeight] = useState(0)

    const topOffset = isHeaderStuck ? 0 : tabsHeight
    const scrollPaddingTop = headerHeight + topOffset

    const shellTransition = useMemo(
        () => ({
            duration: 160,
            update: {
                type: LayoutAnimation.Types.easeInEaseOut,
            },
        }),
        [],
    )

    const handleScroll = useCallback(
        (event) => {
            const nextIsHeaderStuck = event.nativeEvent.contentOffset.y > 0
            setIsHeaderStuck((prev) => {
                if (prev === nextIsHeaderStuck) return prev
                LayoutAnimation.configureNext(shellTransition)
                return nextIsHeaderStuck
            })
        },
        [shellTransition],
    )

    const onTabsLayout = useCallback(
        (event) => {
            const height = event.nativeEvent.layout.height
            if (height > 0 && height !== tabsHeight) {
                setTabsHeight(height)
            }
        },
        [tabsHeight],
    )

    const onHeaderLayout = useCallback(
        (event) => {
            const height = event.nativeEvent.layout.height
            if (height > 0 && height !== headerHeight) {
                setHeaderHeight(height)
            }
        },
        [headerHeight],
    )

    return (
        <View className="flex-1 bg-[--bg-color]">
            <View
                style={[styles.modeTabsLayer, { top: isHeaderStuck ? -tabsHeight : 0 }]}
                onLayout={onTabsLayout}
            >
                {modeTabs}
            </View>
            <View style={[styles.symbolHeaderLayer, { top: topOffset }]} onLayout={onHeaderLayout}>
                <View className="bg-[--bg-color]">{symbolHeader}</View>
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={[styles.scrollContent, { paddingTop: scrollPaddingTop }]}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                onScroll={handleScroll}
                scrollEventThrottle={16}
            >
                <View style={styles.content}>{content}</View>

                {bottomArea ? <View style={styles.bottomArea}>{bottomArea}</View> : null}
            </ScrollView>
        </View>
    )
}

const styles = StyleSheet.create({
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: 24,
    },
    modeTabsLayer: {
        position: 'absolute',
        left: 0,
        right: 0,
        zIndex: 11,
        backgroundColor: 'transparent',
    },
    symbolHeaderLayer: {
        position: 'absolute',
        left: 0,
        right: 0,
        zIndex: 10,
    },
    content: {
        flex: 1,
    },
})
