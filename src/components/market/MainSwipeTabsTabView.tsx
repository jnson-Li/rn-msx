import React, { useCallback, useMemo, useState } from 'react'
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View,
    type LayoutChangeEvent,
    type StyleProp,
    type TextStyle,
    type ViewStyle,
} from 'react-native'
import { TabView, type Route, type TabBarProps } from 'react-native-tab-view'
import { useSelector } from 'react-redux'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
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
    onSwipeStateChange?: (swiping: boolean) => void
}

type ReanimatedIndicatorTabBarProps = TabBarProps<MainSwipeTabsRoute> & {
    activeColor: string
    inactiveColor: string
    gap: number
    scrollEnabled: boolean
    tabTextSize: number
    tabPaddingHorizontal: number
    tabPaddingVertical: number
    tabBarStyle?: StyleProp<ViewStyle>
    tabBarContentContainerStyle?: StyleProp<ViewStyle>
    tabStyle?: StyleProp<ViewStyle>
    labelStyle?: StyleProp<TextStyle>
    indicatorStyle?: StyleProp<ViewStyle>
}

type TabMetrics = {
    x: number
    width: number
}

const INDICATOR_WIDTH = 16
const INDICATOR_GAP = proportionalVerticalScale(8)

function ReanimatedIndicatorTabBar({
    navigationState,
    jumpTo,
    activeColor,
    inactiveColor,
    gap,
    scrollEnabled,
    tabTextSize,
    tabPaddingHorizontal,
    tabPaddingVertical,
    tabBarStyle,
    tabBarContentContainerStyle,
    tabStyle,
    labelStyle,
    indicatorStyle,
}: ReanimatedIndicatorTabBarProps) {
    const [textWidths, setTextWidths] = useState<Record<string, number>>({})
    const [tabMetrics, setTabMetrics] = useState<Record<string, TabMetrics>>({})
    const indicatorLeft = useSharedValue(0)
    const indicatorWidth = useSharedValue(0)

    const indicatorMetrics = useMemo(() => {
        const layouts: Record<string, { left: number; width: number }> = {}

        navigationState.routes.forEach((route) => {
            const tab = tabMetrics[route.key]
            const textWidth = textWidths[route.key]
            if (!tab || textWidth === undefined) {
                return
            }

            layouts[route.key] = {
                left: tab.x + (tab.width - textWidth) / 2 + (textWidth - INDICATOR_WIDTH) / 2,
                width: INDICATOR_WIDTH,
            }
        })

        return layouts
    }, [navigationState.routes, tabMetrics, textWidths])

    const allMeasured = navigationState.routes.every(
        (route) => textWidths[route.key] !== undefined && tabMetrics[route.key] !== undefined,
    )

    const animatedIndicatorStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: withTiming(indicatorLeft.value, { duration: 250 }) }],
        width: withTiming(indicatorWidth.value, { duration: 250 }),
    }))

    const onTextLayout = useCallback(
        (routeKey: string) => (event: LayoutChangeEvent) => {
            const nextWidth = Math.ceil(event.nativeEvent.layout.width)
            setTextWidths((prev) =>
                prev[routeKey] === nextWidth ? prev : { ...prev, [routeKey]: nextWidth },
            )
        },
        [],
    )

    const onTabLayout = useCallback(
        (routeKey: string) => (event: LayoutChangeEvent) => {
            const { x, width } = event.nativeEvent.layout
            const nextMetrics = {
                x: Math.ceil(x),
                width: Math.ceil(width),
            }

            setTabMetrics((prev) => {
                const current = prev[routeKey]
                if (current && current.x === nextMetrics.x && current.width === nextMetrics.width) {
                    return prev
                }

                return {
                    ...prev,
                    [routeKey]: nextMetrics,
                }
            })
        },
        [],
    )

    React.useEffect(() => {
        if (!allMeasured) return

        const activeRoute = navigationState.routes[navigationState.index]
        if (!activeRoute) return

        const layout = indicatorMetrics[activeRoute.key]
        if (!layout) return

        indicatorLeft.value = layout.left
        indicatorWidth.value = layout.width
    }, [
        allMeasured,
        indicatorLeft,
        indicatorMetrics,
        indicatorWidth,
        navigationState.index,
        navigationState.routes,
    ])

    return (
        <View style={[styles.tabBar, tabBarStyle]}>
            <ScrollView
                horizontal
                bounces={false}
                scrollEnabled={scrollEnabled}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[
                    styles.reanimatedTabBarContent,
                    tabBarContentContainerStyle,
                ]}
            >
                {navigationState.routes.map((route, index) => {
                    const focused = navigationState.index === index

                    return (
                        <TouchableOpacity
                            key={route.key}
                            activeOpacity={0.7}
                            onLayout={onTabLayout(route.key)}
                            onPress={() => jumpTo(route.key)}
                            style={[
                                styles.tab,
                                {
                                    // paddingHorizontal: tabPaddingHorizontal,
                                    // paddingVertical: tabPaddingVertical,
                                    marginRight:
                                        index === navigationState.routes.length - 1 ? 0 : gap,
                                },
                                tabStyle,
                            ]}
                        >
                            <Text
                                onLayout={onTextLayout(route.key)}
                                style={[
                                    styles.label,
                                    {
                                        fontSize: tabTextSize,
                                        color: focused ? activeColor : inactiveColor,
                                    },
                                    labelStyle,
                                ]}
                            >
                                {route.title}
                            </Text>
                        </TouchableOpacity>
                    )
                })}

                {allMeasured ? (
                    <Animated.View
                        pointerEvents="none"
                        style={[styles.indicator, animatedIndicatorStyle, indicatorStyle]}
                    />
                ) : null}
            </ScrollView>
            <View
                pointerEvents="none"
                style={styles.indicatorTrack}
                className="bg-[--color-border-header2]"
            />
        </View>
    )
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
    onSwipeStateChange,
}: Props) {
    const { width } = useWindowDimensions()
    const [containerWidth, setContainerWidth] = useState(0)
    const { theme } = useSelector((state: any) => state.user)
    const resolvedActiveColor = activeColor ?? (theme === 'dark' ? '#ffffff' : '#000000')
    const resolvedInactiveColor =
        inactiveColor ?? (theme === 'dark' ? 'rgba(255, 255, 255, 0.40)' : '#AFAFAF')
    const indicatorStyleDefault = {
        backgroundColor: theme === 'dark' ? '#ffffff' : '#000000',
    }

    const handleContainerLayout = useCallback((event: LayoutChangeEvent) => {
        const nextWidth = Math.ceil(event.nativeEvent.layout.width)

        setContainerWidth((prev) => (prev === nextWidth ? prev : nextWidth))
    }, [])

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
                            containerStyle: StyleSheet.flatten([styles.tabBar, tabBarStyle]) ?? {},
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
                <ReanimatedIndicatorTabBar
                    {...props}
                    activeColor={resolvedActiveColor}
                    inactiveColor={resolvedInactiveColor}
                    gap={gap}
                    scrollEnabled={scrollEnabled}
                    tabTextSize={tabTextSize}
                    tabPaddingHorizontal={tabPaddingHorizontal}
                    tabPaddingVertical={tabPaddingVertical}
                    tabBarStyle={tabBarStyle}
                    tabBarContentContainerStyle={tabBarContentContainerStyle}
                    tabStyle={tabStyle}
                    labelStyle={labelStyle}
                    indicatorStyle={indicatorStyle || indicatorStyleDefault}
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
        <View
            style={[fillHeight ? styles.fill : undefined, !fillHeight ? { minHeight } : undefined]}
            onLayout={handleContainerLayout}
        >
            <TabView
                navigationState={{ index, routes }}
                renderScene={renderScene}
                onIndexChange={onIndexChange}
                initialLayout={{ width: containerWidth || width }}
                swipeEnabled={swipeEnabled}
                lazy={lazy}
                renderTabBar={renderTabBar}
                onSwipeStart={() => onSwipeStateChange?.(true)}
                onSwipeEnd={() => onSwipeStateChange?.(false)}
                style={fillHeight ? styles.fill : { minHeight }}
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
        position: 'relative',
        marginBottom: proportionalVerticalScale(4),
    },
    reanimatedTabBarContent: {
        position: 'relative',
        paddingBottom: INDICATOR_GAP,
    },
    tab: {
        width: 'auto',
        height: proportionalVerticalScale(44),
        alignItems: 'center',
        justifyContent: 'center',
    },
    label: {
        margin: 0,
        lineHeight: proportionalFontScale(24),
        fontWeight: '600',
    },
    indicator: {
        position: 'absolute',
        left: 0,
        bottom: 1,
        backgroundColor: '#B7F51D',
        height: proportionalVerticalScale(2),
    },
    indicatorTrack: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 1,
    },
})
