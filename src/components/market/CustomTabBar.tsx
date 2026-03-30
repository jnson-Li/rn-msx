import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
    Animated,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
    type LayoutChangeEvent,
    type TextStyle,
    type ViewStyle,
} from 'react-native'
import { type NavigationState, type Route, type SceneRendererProps } from 'react-native-tab-view'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

export interface CustomTabBarRoute extends Route {
    title: string
}

export interface CustomTabBarTheme {
    containerClassName?: string
    contentContainerClassName?: string
    containerStyle?: ViewStyle
    contentContainerStyle?: ViewStyle

    tabWidth?: number
    tabHorizontalGap?: number
    tabPaddingHorizontal?: number
    tabPaddingVertical?: number
    tabStyle?: ViewStyle

    activeTextClassName?: string
    inactiveTextClassName?: string
    activeTextStyle?: TextStyle
    inactiveTextStyle?: TextStyle

    indicatorColor?: string
    indicatorWidth?: number
    indicatorHeight?: number
    indicatorRadius?: number
    indicatorBottomOffset?: number

    showIndicator?: boolean
    scrollEnabled?: boolean
    centerActiveTab?: boolean
}

interface Props extends SceneRendererProps {
    navigationState: NavigationState<CustomTabBarRoute>
    jumpTo: (key: string) => void
    theme?: CustomTabBarTheme
}

type TabMetrics = {
    x: number
    width: number
}

const DEFAULT_THEME: Required<CustomTabBarTheme> = {
    containerClassName: '',
    contentContainerClassName: 'items-center ',
    containerStyle: {},
    contentContainerStyle: {},
    tabWidth: 0,
    tabHorizontalGap: proportionalScale(18),
    tabPaddingHorizontal: 0,
    tabPaddingVertical: 0,
    tabStyle: {},
    activeTextClassName: 'text-white',
    inactiveTextClassName: 'text-[#6E6E73]',
    activeTextStyle: {},
    inactiveTextStyle: {},
    indicatorColor: '#B7F51D',
    indicatorWidth: proportionalScale(22),
    indicatorHeight: proportionalVerticalScale(2),
    indicatorRadius: proportionalScale(999),
    indicatorBottomOffset: 0,
    showIndicator: true,
    scrollEnabled: true,
    centerActiveTab: true,
}

export default function CustomTabBar({ navigationState, jumpTo, theme }: Props) {
    const mergedTheme = useMemo(
        () => ({
            ...DEFAULT_THEME,
            ...(theme || {}),
        }),
        [theme],
    )
    const scrollViewRef = useRef<ScrollView>(null)
    const indicatorTranslateX = useRef(new Animated.Value(0)).current
    const [tabMetrics, setTabMetrics] = useState<Record<string, TabMetrics>>({})
    const [containerWidth, setContainerWidth] = useState(0)
    const [contentWidth, setContentWidth] = useState(0)

    const activeRoute = navigationState.routes[navigationState.index]
    const allMeasured = navigationState.routes.every((route) => !!tabMetrics[route.key])

    const getIndicatorMetrics = useCallback(
        (routeKey: string) => {
            const metrics = tabMetrics[routeKey]
            if (!metrics) return null

            const indicatorWidth = mergedTheme.indicatorWidth

            return {
                x: metrics.x + (metrics.width - indicatorWidth) / 2,
            }
        },
        [mergedTheme.indicatorWidth, tabMetrics],
    )

    const scrollToActiveTab = useCallback(
        (routeKey: string, animated = true) => {
            if (!mergedTheme.scrollEnabled || !mergedTheme.centerActiveTab || !containerWidth)
                return

            const metrics = tabMetrics[routeKey]
            if (!metrics) return

            const targetX = Math.max(
                0,
                Math.min(
                    metrics.x + metrics.width / 2 - containerWidth / 2,
                    contentWidth - containerWidth,
                ),
            )

            scrollViewRef.current?.scrollTo({ x: targetX, animated })
        },
        [
            containerWidth,
            contentWidth,
            mergedTheme.centerActiveTab,
            mergedTheme.scrollEnabled,
            tabMetrics,
        ],
    )

    useEffect(() => {
        if (!mergedTheme.showIndicator || !activeRoute || !allMeasured) return

        const nextMetrics = getIndicatorMetrics(activeRoute.key)
        if (!nextMetrics) return

        Animated.parallel([
            Animated.timing(indicatorTranslateX, {
                toValue: nextMetrics.x,
                duration: 220,
                useNativeDriver: false,
            }),
        ]).start()

        scrollToActiveTab(activeRoute.key)
    }, [
        activeRoute,
        allMeasured,
        getIndicatorMetrics,
        indicatorTranslateX,
        mergedTheme.showIndicator,
        scrollToActiveTab,
    ])

    const onContainerLayout = useCallback((event: LayoutChangeEvent) => {
        setContainerWidth(event.nativeEvent.layout.width)
    }, [])

    const onContentSizeChange = useCallback((width: number) => {
        setContentWidth(width)
    }, [])

    const onTabLayout = useCallback(
        (routeKey: string) => (event: LayoutChangeEvent) => {
            const { x, width } = event.nativeEvent.layout

            setTabMetrics((prev) => {
                const previous = prev[routeKey]
                if (previous && previous.x === x && previous.width === width) {
                    return prev
                }

                return {
                    ...prev,
                    [routeKey]: {
                        x,
                        width,
                    },
                }
            })
        },
        [],
    )

    return (
        <View
            className={mergedTheme.containerClassName}
            style={[styles.container, mergedTheme.containerStyle]}
            onLayout={onContainerLayout}
        >
            <ScrollView
                ref={scrollViewRef}
                horizontal
                bounces={false}
                scrollEnabled={mergedTheme.scrollEnabled}
                showsHorizontalScrollIndicator={false}
                contentContainerClassName={mergedTheme.contentContainerClassName}
                contentContainerStyle={[styles.contentContainer, mergedTheme.contentContainerStyle]}
                onContentSizeChange={onContentSizeChange}
            >
                {navigationState.routes.map((route, index) => {
                    const focused = navigationState.index === index
                    const isLast = index === navigationState.routes.length - 1

                    return (
                        <Pressable
                            key={route.key}
                            onLayout={onTabLayout(route.key)}
                            onPress={() => jumpTo(route.key)}
                            style={[
                                styles.tab,
                                {
                                    width: mergedTheme.tabWidth || undefined,
                                    paddingHorizontal: mergedTheme.tabPaddingHorizontal,
                                    paddingVertical: mergedTheme.tabPaddingVertical,
                                    paddingBottom:
                                        mergedTheme.tabPaddingVertical +
                                        mergedTheme.indicatorHeight +
                                        proportionalVerticalScale(4),
                                    marginRight: isLast ? 0 : mergedTheme.tabHorizontalGap,
                                },
                                mergedTheme.tabStyle,
                            ]}
                        >
                            <Text
                                className={
                                    focused
                                        ? 'text-[--color-text] '
                                        : 'text-[--color-text-subtle-weak] '
                                }
                                style={[
                                    styles.label,
                                    focused
                                        ? mergedTheme.activeTextStyle
                                        : mergedTheme.inactiveTextStyle,
                                ]}
                            >
                                {route.title}
                            </Text>
                        </Pressable>
                    )
                })}

                {mergedTheme.showIndicator && allMeasured ? (
                    <Animated.View
                        pointerEvents="none"
                        style={[
                            styles.indicator,
                            {
                                height: mergedTheme.indicatorHeight,
                                borderRadius: mergedTheme.indicatorRadius,
                                backgroundColor: mergedTheme.indicatorColor,
                                bottom: mergedTheme.indicatorBottomOffset,
                                width: mergedTheme.indicatorWidth,
                                transform: [{ translateX: indicatorTranslateX }],
                            },
                        ]}
                    />
                ) : null}
            </ScrollView>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        position: 'relative',
    },
    contentContainer: {
        alignItems: 'center',
    },
    tab: {
        minHeight: 0,
        justifyContent: 'center',
        alignItems: 'center',
    },
    label: {
        flexShrink: 0,
        fontSize: proportionalFontScale(17),
        lineHeight: proportionalFontScale(24),
        fontWeight: '500',
    },
    indicator: {
        position: 'absolute',
        left: 0,
    },
})
