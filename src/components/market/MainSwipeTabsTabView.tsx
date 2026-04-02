import React, { useCallback, useMemo, useState } from 'react'
import {
    StyleSheet,
    useWindowDimensions,
    View,
    type LayoutChangeEvent,
    type StyleProp,
    type TextStyle,
    type ViewStyle,
} from 'react-native'
import {
    TabBar,
    TabView,
    type Route,
    type TabBarProps,
    type TabDescriptor,
} from 'react-native-tab-view'
import { useSelector } from 'react-redux'
import CustomTabBar from './CustomTabBar'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

export interface MainSwipeTabsRoute extends Route {
    title: string
}

interface Props {
    index: number
    routes: MainSwipeTabsRoute[]
    onIndexChange: (index: number) => void
    renderScene: (props: { route: MainSwipeTabsRoute }) => React.ReactNode
    swipeEnabled?: boolean
    lazy?: boolean
    minHeight?: number
    fillHeight?: boolean
    scrollEnabled?: boolean
    showIndicator?: boolean
    tabTextSize?: number
    activeColor?: string
    inactiveColor?: string
    gap?: number
    tabPaddingHorizontal?: number
    tabPaddingVertical?: number
    tabBarStyle?: StyleProp<ViewStyle>
    tabBarContentContainerStyle?: StyleProp<ViewStyle>
    tabStyle?: StyleProp<ViewStyle>
    labelStyle?: StyleProp<TextStyle>
    indicatorStyle?: StyleProp<ViewStyle>
}

export default function MainSwipeTabs({
    index,
    routes,
    onIndexChange,
    renderScene,
    swipeEnabled = true,
    lazy = true,
    minHeight = proportionalVerticalScale(400),
    fillHeight = false,
    scrollEnabled = true,
    showIndicator = true,
    tabTextSize = proportionalFontScale(17),
    activeColor,
    inactiveColor,
    gap = proportionalScale(30),
    tabPaddingHorizontal = 0,
    tabPaddingVertical = 0,
    tabBarStyle,
    tabBarContentContainerStyle,
    tabStyle,
    labelStyle,
    indicatorStyle,
}: Props) {
    const { width } = useWindowDimensions()
    const [sceneHeights, setSceneHeights] = useState<Record<string, number>>({})
    const [containerHeight, setContainerHeight] = useState(0)
    const [containerWidth, setContainerWidth] = useState(0)
    const { theme } = useSelector((state: any) => state.user)
    const resolvedActiveColor = activeColor ?? (theme === 'dark' ? '#ffffff' : '#000000')
    const resolvedInactiveColor =
        inactiveColor ?? (theme === 'dark' ? 'rgba(255, 255, 255, 0.40)' : '#AFAFAF')

    const currentHeight = useMemo(() => {
        const route = routes[index]
        if (!route) return minHeight

        return Math.max(sceneHeights[route.key] ?? 0, minHeight, fillHeight ? containerHeight : 0)
    }, [containerHeight, fillHeight, index, minHeight, routes, sceneHeights])

    const handleSceneLayout = useCallback(
        (routeKey: string) => (event: LayoutChangeEvent) => {
            const nextHeight = Math.ceil(event.nativeEvent.layout.height)

            setSceneHeights((prev) => {
                if (prev[routeKey] === nextHeight) {
                    return prev
                }

                return {
                    ...prev,
                    [routeKey]: nextHeight,
                }
            })
        },
        [],
    )

    const wrappedRenderScene = useCallback(
        ({ route }: { route: MainSwipeTabsRoute }) => (
            <View onLayout={handleSceneLayout(route.key)}>{renderScene({ route })}</View>
        ),
        [handleSceneLayout, renderScene],
    )

    const handleContainerLayout = useCallback((event: LayoutChangeEvent) => {
        const nextWidth = Math.ceil(event.nativeEvent.layout.width)
        const nextHeight = Math.ceil(event.nativeEvent.layout.height)

        setContainerWidth((prev) => (prev === nextWidth ? prev : nextWidth))
        setContainerHeight((prev) => (prev === nextHeight ? prev : nextHeight))
    }, [])

    const tabBarOptions = useMemo<Record<string, TabDescriptor<MainSwipeTabsRoute>>>(
        () =>
            Object.fromEntries(
                routes.map((route) => [
                    route.key,
                    {
                        labelStyle: [styles.label, { fontSize: tabTextSize }, labelStyle],
                    },
                ]),
            ),
        [labelStyle, routes, tabTextSize],
    )

    const renderTabBar = useCallback(
        (props: TabBarProps<MainSwipeTabsRoute>) => {
            if (!showIndicator) {
                return (
                    <CustomTabBar
                        {...props}
                        theme={{
                            showIndicator: false,
                            scrollEnabled,
                            tabHorizontalGap: gap,
                            tabPaddingHorizontal,
                            tabPaddingVertical,
                            containerStyle:
                                StyleSheet.flatten([styles.tabBar, tabBarStyle]) ?? {},
                            contentContainerStyle:
                                StyleSheet.flatten(tabBarContentContainerStyle) ?? {},
                            tabStyle:
                                StyleSheet.flatten([
                                    styles.tab,
                                    {
                                        paddingHorizontal: tabPaddingHorizontal,
                                        paddingVertical: tabPaddingVertical,
                                    },
                                    tabStyle,
                                ]) ?? {},
                            activeTextStyle:
                                StyleSheet.flatten([
                                    styles.label,
                                    { fontSize: tabTextSize, color: resolvedActiveColor },
                                    labelStyle,
                                ]) ?? {},
                            inactiveTextStyle:
                                StyleSheet.flatten([
                                    styles.label,
                                    { fontSize: tabTextSize, color: resolvedInactiveColor },
                                    labelStyle,
                                ]) ?? {},
                        }}
                    />
                )
            }

            return (
                <TabBar
                    {...props}
                    options={tabBarOptions}
                    scrollEnabled={scrollEnabled}
                    activeColor={resolvedActiveColor}
                    inactiveColor={resolvedInactiveColor}
                    gap={gap}
                    bounces={false}
                    style={[styles.tabBar, tabBarStyle]}
                    contentContainerStyle={tabBarContentContainerStyle}
                    tabStyle={[
                        styles.tab,
                        {
                            paddingHorizontal: tabPaddingHorizontal,
                            paddingVertical: tabPaddingVertical,
                        },
                        tabStyle,
                    ]}
                    indicatorStyle={[styles.indicator, indicatorStyle]}
                />
            )
        },
        [
            gap,
            indicatorStyle,
            labelStyle,
            resolvedActiveColor,
            resolvedInactiveColor,
            scrollEnabled,
            showIndicator,
            tabBarContentContainerStyle,
            tabBarOptions,
            tabBarStyle,
            tabTextSize,
            tabPaddingHorizontal,
            tabPaddingVertical,
            tabStyle,
        ],
    )

    if (!containerWidth) {
        return (
            <View
                style={[
                    fillHeight ? styles.fill : undefined,
                    !fillHeight ? { minHeight } : undefined,
                ]}
                onLayout={handleContainerLayout}
            />
        )
    }

    return (
        <View style={fillHeight ? styles.fill : undefined} onLayout={handleContainerLayout}>
            <TabView
                navigationState={{ index, routes }}
                renderScene={wrappedRenderScene}
                onIndexChange={onIndexChange}
                initialLayout={{ width: containerWidth || width }}
                swipeEnabled={swipeEnabled}
                lazy={lazy}
                renderTabBar={renderTabBar}
                style={{ height: currentHeight }}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    fill: {
        flex: 1,
    },
    tabBar: {
        backgroundColor: 'transparent',
        elevation: 0,
        shadowOpacity: 0,
        borderBottomWidth: 0,
    },
    tab: {
        width: 'auto',
    },
    label: {
        margin: 0,
        lineHeight: proportionalFontScale(24),
        fontWeight: '500',
    },
    indicator: {
        backgroundColor: '#B7F51D',
        height: proportionalVerticalScale(2),
        borderRadius: proportionalScale(999),
    },
})
