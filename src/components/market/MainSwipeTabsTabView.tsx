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
import { useSelector, useDispatch } from 'react-redux'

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

const DEFAULT_ACTIVE_COLOR = '#FFFFFF'
const DEFAULT_INACTIVE_COLOR = '#6E6E73'

export default function MainSwipeTabs({
    index,
    routes,
    onIndexChange,
    renderScene,
    swipeEnabled = true,
    lazy = true,
    minHeight = 400,
    fillHeight = false,
    scrollEnabled = true,
    showIndicator = true,
    tabTextSize = 16,
    activeColor = DEFAULT_ACTIVE_COLOR,
    inactiveColor = DEFAULT_INACTIVE_COLOR,
    gap = 28,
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
    const { theme } = useSelector((state: any) => state.user)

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
        const nextHeight = Math.ceil(event.nativeEvent.layout.height)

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
        (props: TabBarProps<MainSwipeTabsRoute>) => (
            <TabBar
                {...props}
                options={tabBarOptions}
                scrollEnabled={scrollEnabled}
                activeColor={theme === 'dark' ? '#FFF' : '#000'}
                inactiveColor={theme === 'dark' ? 'rgba(255, 255, 255, 0.40)' : '#AFAFAF'}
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
                renderIndicator={showIndicator ? undefined : () => null}
            />
        ),
        [
            activeColor,
            gap,
            inactiveColor,
            indicatorStyle,
            scrollEnabled,
            showIndicator,
            tabBarContentContainerStyle,
            tabBarOptions,
            tabBarStyle,
            tabPaddingHorizontal,
            tabPaddingVertical,
            tabStyle,
        ],
    )

    return (
        <View style={fillHeight ? styles.fill : undefined} onLayout={handleContainerLayout}>
            <TabView
                navigationState={{ index, routes }}
                renderScene={wrappedRenderScene}
                onIndexChange={onIndexChange}
                initialLayout={{ width }}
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
        fontWeight: '500',
    },
    indicator: {
        backgroundColor: '#B7F51D',
        height: 2,
        borderRadius: 999,
    },
})
