import React from 'react'
import { useWindowDimensions } from 'react-native'
import { TabView } from 'react-native-tab-view'
import CustomTabBar, { type CustomTabBarRoute, type CustomTabBarTheme } from './CustomTabBar'

interface Props {
    tabHeight: number
    index: number
    routes: CustomTabBarRoute[]
    onIndexChange: (index: number) => void
    renderScene: (props: { route: CustomTabBarRoute }) => React.ReactNode
    tabBarTheme?: CustomTabBarTheme
    swipeEnabled?: boolean
    lazy?: boolean
}

export default function MainSwipeTabs({
    tabHeight,
    index,
    routes,
    onIndexChange,
    renderScene,
    tabBarTheme,
    swipeEnabled = true,
    lazy = true,
}: Props) {
    const { width } = useWindowDimensions()

    return (
        <TabView
            navigationState={{ index, routes }}
            renderScene={renderScene}
            onIndexChange={onIndexChange}
            initialLayout={{ width }}
            swipeEnabled={swipeEnabled}
            lazy={lazy}
            renderTabBar={(props) => <CustomTabBar {...props} theme={tabBarTheme} />}
            style={{ backgroundColor: '#000', height: tabHeight }}
        />
    )
}
