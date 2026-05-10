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
const { width } = Dimensions.get('window')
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

    console.log('[ swipeEnabledState ] >', swipeEnabledState)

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
                    tabs?.[initialTab] ? tabs[initialTab].key || `tab_${initialTab}` : undefined
                }
            >
                {tabs && tabs.length > 0 ? (
                    tabs.map((item, index) => (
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

    // Reanimated shared values
    const leftShared = useSharedValue(0)
    const widthShared = useSharedValue(0)

    // 防止快速滑动动画错乱
    const animatingRef = useRef(false)
    const lastChangeTimeRef = useRef(0)

    // 计算每个 Tab 的布局
    const tabLayouts = useMemo(() => {
        let layouts = {}
        let left = 0
        state.routes.forEach((route) => {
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
    }, [state.routes, textWidths, tabHorizontalPadding])

    const allMeasured = state.routes.every((r) => textWidths[r.key])

    // 动画样式
    const indicatorStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: withTiming(leftShared.value, { duration: 250 }) }],
        width: withTiming(widthShared.value, { duration: 250 }),
    }))

    // 初始化 & 切换语言后
    useEffect(() => {
        if (!allMeasured) return

        const route = state.routes[state.index]
        const layout = tabLayouts[route.key]
        if (layout) {
            leftShared.value = layout.textLeft
            widthShared.value = layout.width
        }
    }, [state.index, allMeasured, tabLayouts])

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
            leftShared.value = withTiming(layout.textLeft, { duration: 250 })
            widthShared.value = withTiming(layout.width, { duration: 250 })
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
        tabItem: { paddingVertical: 12, paddingRight: tabHorizontalPadding },
        tabLabel: {
            fontSize: fontSizeMap[textSize],
            color: jsTheme[theme].colorTextSubtle,
            fontWeight: '500',
        },
        activeTabLabel: { color: jsTheme[theme].colorText },
        indicator: {
            position: 'absolute',
            bottom: 0,
            height: 2,
            backgroundColor: jsTheme[theme].colorText,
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
                {state.routes.map((route, index) => {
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
                            <Text
                                style={[styles.tabLabel, isFocused && styles.activeTabLabel]}
                                onLayout={onTextLayout(route.key)}
                            >
                                {label}
                            </Text>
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
