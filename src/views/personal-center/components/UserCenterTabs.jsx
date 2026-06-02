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
    tabBar: {
        flexDirection: 'row',
        paddingHorizontal: proportionalScale(40),
        marginTop: proportionalVerticalScale(44),
        marginBottom: proportionalVerticalScale(24),
        gap: proportionalScale(40),
    },
    tabItem: {
        alignItems: 'center',
        paddingBottom: proportionalVerticalScale(10),
    },
    tabTitle: {
        fontSize: proportionalFontScale(22),
        lineHeight: proportionalFontScale(30),
        fontWeight: '600',
    },
    indicator: {
        position: 'absolute',
        bottom: 0,
        width: proportionalScale(40),
        height: proportionalVerticalScale(4),
        borderRadius: proportionalVerticalScale(2),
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
                                fontFamily="semibold"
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
            navigationState={{ index, routes }}
            renderScene={renderScene}
            onIndexChange={onIndexChange}
            initialLayout={{ width: layout.width }}
            renderTabBar={renderTabBar}
        />
    )
}
