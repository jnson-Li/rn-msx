import React, { useMemo } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import {
    TabBar,
    type NavigationState,
    type Route,
    type SceneRendererProps,
    type TabDescriptor,
} from 'react-native-tab-view'

export interface CustomTabBarRoute extends Route {
    title: string
}

export interface CustomTabBarTheme {
    containerClassName?: string
    contentContainerClassName?: string

    tabWidth?: number
    tabHorizontalGap?: number
    tabPaddingHorizontal?: number
    tabPaddingVertical?: number

    activeTextClassName?: string
    inactiveTextClassName?: string
    activeTextStyle?: any
    inactiveTextStyle?: any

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

const DEFAULT_THEME: Required<CustomTabBarTheme> = {
    containerClassName: 'mb-8',
    contentContainerClassName: 'items-center',
    tabWidth: 0,
    tabHorizontalGap: 16,
    tabPaddingHorizontal: 8,
    tabPaddingVertical: 8,

    // Keep typography metrics stable between focused/unfocused states.
    activeTextClassName: 'text-white',
    inactiveTextClassName: 'text-[#6E6E73]',
    activeTextStyle: {},
    inactiveTextStyle: {},

    indicatorColor: '#B7F51D',
    indicatorWidth: 28,
    indicatorHeight: 4,
    indicatorRadius: 999,
    indicatorBottomOffset: 0,

    showIndicator: true,
    scrollEnabled: true,
    centerActiveTab: true,
}

export default function CustomTabBar({ navigationState, position, jumpTo, layout, theme }: Props) {
    const mergedTheme = useMemo(
        () => ({
            ...DEFAULT_THEME,
            ...(theme || {}),
        }),
        [theme],
    )

    const options = useMemo<Record<string, TabDescriptor<CustomTabBarRoute>>>(
        () =>
            navigationState.routes.reduce<Record<string, TabDescriptor<CustomTabBarRoute>>>(
                (acc, route) => {
                    acc[route.key] = {
                        label: ({ focused }) => (
                            <Text
                                className={`text-[16px] font-semibold ${
                                    focused
                                        ? mergedTheme.activeTextClassName
                                        : mergedTheme.inactiveTextClassName
                                }`}
                                style={[
                                    styles.label,
                                    focused
                                        ? mergedTheme.activeTextStyle
                                        : mergedTheme.inactiveTextStyle,
                                ]}
                            >
                                {route.title}
                            </Text>
                        ),
                    }

                    return acc
                },
                {},
            ),
        [
            mergedTheme.activeTextClassName,
            mergedTheme.inactiveTextClassName,
            mergedTheme.activeTextStyle,
            mergedTheme.inactiveTextStyle,
            navigationState.routes,
        ],
    )

    const indicatorStyle = mergedTheme.showIndicator
        ? {
              backgroundColor: mergedTheme.indicatorColor,
              height: mergedTheme.indicatorHeight,
              borderRadius: mergedTheme.indicatorRadius,
              width: mergedTheme.indicatorWidth,
              marginHorizontal: 'auto' as const,
              bottom: mergedTheme.indicatorBottomOffset,
          }
        : styles.hiddenIndicator

    return (
        <View className={mergedTheme.containerClassName}>
            <TabBar
                navigationState={navigationState}
                position={position}
                jumpTo={jumpTo}
                layout={layout}
                options={options}
                scrollEnabled={mergedTheme.scrollEnabled}
                gap={mergedTheme.tabHorizontalGap}
                style={styles.tabBar}
                contentContainerStyle={styles.contentContainer}
                tabStyle={{
                    width: mergedTheme.tabWidth || 'auto',
                    paddingHorizontal: mergedTheme.tabPaddingHorizontal,
                    paddingVertical: mergedTheme.tabPaddingVertical,
                    minHeight: 0,
                }}
                labelStyle={styles.label}
                indicatorStyle={indicatorStyle}
                indicatorContainerStyle={styles.indicatorContainer}
                pressColor="transparent"
                pressOpacity={0.7}
                activeColor="transparent"
                inactiveColor="transparent"
            />
        </View>
    )
}

const styles = StyleSheet.create({
    tabBar: {
        backgroundColor: 'transparent',
        elevation: 0,
        shadowOpacity: 0,
    },
    contentContainer: {
        alignItems: 'center',
    },
    label: {
        flexShrink: 0,
        includeFontPadding: false,
    },
    indicatorContainer: {
        bottom: 0,
    },
    hiddenIndicator: {
        opacity: 0,
        height: 0,
    },
})
