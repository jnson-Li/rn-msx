import React, { useCallback, useMemo, useState } from 'react'
import { useWindowDimensions, View, type LayoutChangeEvent } from 'react-native'
import { TabView } from 'react-native-tab-view'
import CustomTabBar, { type CustomTabBarRoute, type CustomTabBarTheme } from './CustomTabBar'

interface Props {
    index: number
    routes: CustomTabBarRoute[]
    onIndexChange: (index: number) => void
    renderScene: (props: { route: CustomTabBarRoute }) => React.ReactNode
    tabBarTheme?: CustomTabBarTheme
    swipeEnabled?: boolean
    lazy?: boolean
    minHeight?: number
}

export default function MainSwipeTabs({
    index,
    routes,
    onIndexChange,
    renderScene,
    tabBarTheme,
    swipeEnabled = true,
    lazy = true,
    minHeight = 400,
}: Props) {
    const { width } = useWindowDimensions()
    const [sceneHeights, setSceneHeights] = useState<Record<string, number>>({})

    const currentHeight = useMemo(() => {
        const route = routes[index]
        if (!route) return minHeight

        return Math.max(sceneHeights[route.key] ?? 0, minHeight)
    }, [index, minHeight, routes, sceneHeights])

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
        ({ route }: { route: CustomTabBarRoute }) => (
            <View onLayout={handleSceneLayout(route.key)}>{renderScene({ route })}</View>
        ),
        [handleSceneLayout, renderScene],
    )

    return (
        <TabView
            navigationState={{ index, routes }}
            renderScene={wrappedRenderScene}
            onIndexChange={onIndexChange}
            initialLayout={{ width }}
            swipeEnabled={swipeEnabled}
            lazy={lazy}
            renderTabBar={(props) => <CustomTabBar {...props} theme={tabBarTheme} />}
            style={{ height: currentHeight }}
        />
    )
}
