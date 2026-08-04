import React, { useCallback } from 'react'
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native'
import { TabView } from 'react-native-tab-view'
import AppText from '@/components/AppText'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    tabView: {
        flex: 1,
    },
    tabBar: {
        flexDirection: 'row',
        paddingHorizontal: proportionalScale(16),
        marginTop: proportionalVerticalScale(20),
        marginBottom: proportionalVerticalScale(12),
        gap: proportionalScale(24),
    },
    tabItem: {
        alignItems: 'center',
        paddingBottom: proportionalVerticalScale(10),
    },
    tabTitle: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        fontWeight: '500',
    },
    indicator: {
        position: 'absolute',
        bottom: 0,
        width: proportionalScale(20),
        height: proportionalVerticalScale(2),
    },
})

export default function UserCenterTabs({ index, routes, renderScene, onIndexChange }) {
    const layout = useWindowDimensions()

    const renderTabBar = useCallback(
        ({ navigationState, jumpTo }) => (
            <View style={styles.tabBar}>
                {navigationState.routes.map((route, routeIndex) => {
                    const focused = navigationState.index === routeIndex
                    return (
                        <Pressable
                            key={route.key}
                            style={styles.tabItem}
                            onPress={() => jumpTo(route.key)}
                        >
                            <AppText
                                className={
                                    focused ? 'text-[--color-text]' : 'text-[--color-text-weak]'
                                }
                                style={styles.tabTitle}
                                fontFamily="medium"
                            >
                                {route.title}
                            </AppText>
                            {focused && (
                                <View className="bg-[--color-text]" style={styles.indicator} />
                            )}
                        </Pressable>
                    )
                })}
            </View>
        ),
        [],
    )

    return (
        <TabView
            style={styles.tabView}
            navigationState={{ index, routes }}
            renderScene={renderScene}
            onIndexChange={onIndexChange}
            initialLayout={{ width: layout.width }}
            renderTabBar={renderTabBar}
        />
    )
}
