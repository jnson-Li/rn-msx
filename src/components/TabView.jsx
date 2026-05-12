import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs'
import {
    View,
    TouchableOpacity,
    Dimensions,
    Text,
    StyleSheet,
    ScrollView,
    Platform,
    InteractionManager,
    FlatList,
    Pressable,
    VirtualizedList,
} from 'react-native'
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native'
import { jsTheme } from '@/theme/jstheme'
import { proportionalScale } from '@/utils/size-matters'
import { useSelector } from 'react-redux'
import { LinearGradient } from 'expo-linear-gradient'
const Tab = createMaterialTopTabNavigator()
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    Easing,
    runOnJS,
} from 'react-native-reanimated'
import AlignAndroidText from '@/components/AlignAndroidText'

const { width } = Dimensions.get('window')

/** 下划线指示器：设计稿固定宽 16px、高 2px，直角 */
const TAB_INDICATOR_WIDTH = proportionalScale(16)
const TAB_INDICATOR_HEIGHT = 2
export default function TabView({
    tabs,
    children,
    border = 'none',
    textSize = 'sm',
    onChange = () => {},
    initialTab = 0,
    disabledScroll = true,
    independent = false,
    themeOverride,
    ...props
}) {
    const { theme: reduxTheme } = useSelector((state) => state.user)
    const theme = themeOverride ?? reduxTheme
    const [swipeEnabledState, setSwipeEnabledState] = useState(disabledScroll ?? true)
    const isDark = theme === 'dark'
    const themeVars = isDark ? jsTheme.dark : jsTheme.light
    const baseTheme = isDark ? DarkTheme : DefaultTheme
    const themeLay = useMemo(() => {
        return {
            ...baseTheme,
            colors: {
                ...baseTheme.colors,
                background: themeVars.bgColor,
                text: themeVars.colorText,
            },
        }
    }, [isDark])

    const lockSwipe = useCallback((duration = 300) => {
        // lock for duration ms
        setSwipeEnabledState(false)
        // clear any previous
        if (lockSwipe._timer) clearTimeout(lockSwipe._timer)
        lockSwipe._timer = setTimeout(() => setSwipeEnabledState(true), duration)
    }, [])

    const unlockSwipe = useCallback(() => {
        if (lockSwipe._timer) {
            clearTimeout(lockSwipe._timer)
            lockSwipe._timer = null
        }
        setSwipeEnabledState(true)
    }, [])

    const safeTabs = Array.isArray(tabs) ? tabs : []

    const content = (
        <View
            style={{
                flex: 1,
                borderRadius: 10,
                overflow: 'hidden',
            }}
            {...props}
        >
            <Tab.Navigator
                sceneContainerStyle={{ flex: 1 }}
                tabBar={(props) => (
                    <MyTabBar
                        textSize={textSize}
                        border={border}
                        onChange={onChange}
                        onLockSwipe={lockSwipe}
                        onUnlockSwipe={unlockSwipe}
                        themeOverride={themeOverride}
                        {...props}
                    />
                )}
                lazy={true}
                lazyPreloadDistance={1}
                removeClippedSubviews={Platform.OS === 'android'}
                screenOptions={{
                    swipeEnabled: !!swipeEnabledState,
                }}
                initialRouteName={
                    safeTabs[initialTab]
                        ? safeTabs[initialTab].key || `tab_${initialTab}`
                        : undefined
                }
            >
                {safeTabs.length > 0 ? (
                    safeTabs.map((item, index) => (
                        <Tab.Screen
                            name={item.key || `tab_${index}`} // 保证 name/route key 稳定，别用可变 title 作为 name
                            key={item.key || `tab_${index}`}
                            options={{
                                tabBarLabel: item.title,
                                title: item.title,
                            }}
                            children={(navProps) => (
                                <item.component {...navProps} {...(item.customProps || {})} />
                            )}
                        />
                    ))
                ) : (
                    <>
                        <Tab.Screen name="Tab1" component={Tab1} />
                        <Tab.Screen name="Tab2" component={Tab2} />
                    </>
                )}
            </Tab.Navigator>
        </View>
    )

    if (independent) {
        return (
            <NavigationContainer independent={true} theme={themeLay}>
                {content}
            </NavigationContainer>
        )
    }

    return content
}

function MyTabBar({ state, descriptors, navigation, onChange, textSize, border, themeOverride }) {
    const [textWidths, setTextWidths] = useState({})
    const [containerWidth] = useState(width - 30)
    const reduxTheme = useSelector((state) => state.user.theme)
    const theme = themeOverride ?? reduxTheme
    const scrollViewRef = useRef(null)
    const fontSizeMap = { sm: 14, md: 16, lg: 18 }
    const tabHorizontalPadding = 16
    const routes = Array.isArray(state?.routes) ? state.routes : []

    // Reanimated：仅横向位移（宽度固定）
    const leftShared = useSharedValue(0)

    // 防止快速滑动动画错乱
    const animatingRef = useRef(false)
    const lastChangeTimeRef = useRef(0)

    // 计算每个 Tab 的布局
    const tabLayouts = useMemo(() => {
        let layouts = {}
        let left = 0
        routes.forEach((route) => {
            const textWidth = textWidths[route.key] || 0
            const paddingLeft = 0
            const paddingRight = tabHorizontalPadding
            const padding = paddingLeft + paddingRight
            layouts[route.key] = {
                left,
                width: textWidth,
                padding,
                textLeft: left + paddingLeft,
                textCenter: left + paddingLeft + textWidth / 2,
                textRight: left + paddingLeft + textWidth,
            }
            left += textWidth + padding
        })
        return layouts
    }, [routes, textWidths, tabHorizontalPadding])

    const allMeasured = routes.every((r) => textWidths[r.key])

    // 动画样式（横条固定 16×2，无圆角；位移由 leftShared + withTiming 驱动）
    const indicatorStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: leftShared.value }],
        width: TAB_INDICATOR_WIDTH,
        height: TAB_INDICATOR_HEIGHT,
    }))

    // 点击 tab
    const onPress = useCallback(
        (route, index, isFocused) => {
            if (animatingRef.current) return
            const now = Date.now()
            if (now - lastChangeTimeRef.current < 300) return // 节流
            lastChangeTimeRef.current = now

            const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
            })
            if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name)
                onChange(index, route.name)
            }
        },
        [navigation, onChange],
    )

    // 文字测量
    const onTextLayout = useCallback(
        (routeKey) =>
            ({ nativeEvent }) => {
                const w = nativeEvent.layout.width
                setTextWidths((prev) => {
                    const newWidths = { ...prev, [routeKey]: w }
                    const allNowMeasured = state.routes.every((r) => newWidths[r.key])
                    // 🪄 所有文字测量完毕后立即初始化下标线
                    // if (allNowMeasured && widthShared.value === 0) {
                    //     const route = state.routes[state.index]
                    //     const layout = tabLayouts[route.key]
                    //     if (layout) {
                    //         leftShared.value = layout.textLeft
                    //         widthShared.value = layout.width
                    //     }
                    // }
                    return newWidths
                })
            },
        [state.routes, tabLayouts, state.index],
    )
    useEffect(() => {
        if (!allMeasured) return
        const route = state.routes[state.index]
        const layout = tabLayouts[route.key]
        if (layout) {
            const nextLeft = layout.textCenter - TAB_INDICATOR_WIDTH / 2
            leftShared.value = withTiming(nextLeft, { duration: 250 })
        }
    }, [allMeasured, tabLayouts, state.index])

    // useEffect(() => {
    //     if (!allMeasured) return
    //     console.log('[init indicator]', {
    //         allMeasured,
    //         layout: tabLayouts[state.routes[state.index]?.key],
    //     })

    //     const route = state.routes[state.index]
    //     const layout = tabLayouts[route.key]

    //     if (layout) {
    //         leftShared.value = layout.textLeft
    //         widthShared.value = layout.width
    //     }
    // }, [allMeasured, tabLayouts, state.index])

    const styles = StyleSheet.create({
        tabBar: {
            backgroundColor: jsTheme[theme].bgColor,
            borderBottomWidth: 1,
            borderColor: jsTheme[theme].colorBorderLine,
        },
        tabsWrapper: {
            flexDirection: 'row',
            position: 'relative',
            paddingRight: tabHorizontalPadding,
        },
        tabItem: {
            minHeight: 44,
            paddingVertical: 12,
            paddingRight: tabHorizontalPadding,
            justifyContent: 'flex-end',
            alignItems: 'baseline',
        },
        tabLabel: {
            fontSize: fontSizeMap[textSize],
            color: jsTheme[theme].colorTextSubtle,
            fontWeight: '500',
        },
        activeTabLabel: { color: jsTheme[theme].colorText },
        indicator: {
            position: 'absolute',
            bottom: 0,
            backgroundColor: jsTheme[theme].colorText,
            borderRadius: 0,
        },
        rightFade: {
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: 80,
        },
    })

    return (
        <View style={styles.tabBar}>
            <ScrollView
                ref={scrollViewRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.tabsWrapper}
                bounces={false}
            >
                {routes.map((route, index) => {
                    const { options } = descriptors[route.key]
                    const label = options.tabBarLabel ?? options.title ?? route.name
                    const isFocused = state.index === index
                    return (
                        <Pressable
                            key={route.key}
                            style={styles.tabItem}
                            onPress={() => onPress(route, index, isFocused)}
                            activeOpacity={0.7}
                        >
                            <AlignAndroidText
                                style={[styles.tabLabel, isFocused && styles.activeTabLabel]}
                                fontWeight="medium"
                                onLayout={onTextLayout(route.key)}
                            >
                                {label}
                            </AlignAndroidText>
                        </Pressable>
                    )
                })}

                {/* {allMeasured && widthShared.value > 0 && ( */}
                <Animated.View style={[styles.indicator, indicatorStyle]} />
                {/* )} */}
            </ScrollView>
            {/* 隐藏渐变遮罩 */}
            {/* <LinearGradient
                pointerEvents="none"
                colors={[`${jsTheme[theme].bgColor}00`, `${jsTheme[theme].bgColor}FF`]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.rightFade}
            /> */}
        </View>
    )
}

// ... Tab1, Tab2 组件保持不变
const Tab1 = () => {
    return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <Text style={{ fontSize: 20 }}>Tab 1</Text>
        </View>
    )
}
const Tab2 = () => {
    return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <Text style={{ fontSize: 20 }}>Tab 2</Text>
        </View>
    )
}
