import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs'
import {
    Animated,
    View,
    TouchableOpacity,
    Dimensions,
    Text,
    StyleSheet,
    ScrollView,
    Easing,
    Platform,
    InteractionManager,
    FlatList,
    VirtualizedList,
} from 'react-native'
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'
import { LinearGradient } from 'expo-linear-gradient'
const Tab = createMaterialTopTabNavigator()
const { width, height } = Dimensions.get('window')

export default function TabView({
    tabs,
    children,
    border = 'none',
    textSize = 'md',
    onChange = () => {},
    initialTab = 0,
    disabledScroll = true,
    independent = false,
}) {
    const { theme } = useSelector((state) => state.user)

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

    const content = (
        <View
            style={{
                flex: 1,
                borderRadius: 10,
                overflow: 'hidden',
            }}
        >
            <Tab.Navigator
                sceneContainerStyle={{ flex: 1 }}
                tabBar={(props) => (
                    <MyTabBar textSize={textSize} border={border} onChange={onChange} {...props} />
                )}
                lazy={true}
                lazyPreloadDistance={1}
                removeClippedSubviews={Platform.OS === 'android'}
                screenOptions={{
                    swipeEnabled: disabledScroll,
                }}
                initialRouteName={
                    tabs?.[initialTab] ? tabs[initialTab].key || `tab_${initialTab}` : undefined
                }
            >
                {tabs && tabs.length > 0 ? (
                    tabs.map((item, index) => (
                        <Tab.Screen
                            name={item.key || `tab_${index}`}
                            key={index}
                            options={{
                                tabBarLabel: item.title,
                                title: item.title,
                            }}
                            children={(navProps) => (
                                <item.component
                                    {...navProps}
                                    {...(item.customProps || {})}
                                    isFocused={navProps.route.state?.index === index}
                                />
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

function MyTabBar({ state, descriptors, navigation, onChange, textSize, border }) {
    const [textWidths, setTextWidths] = useState({})
    const [containerWidth, setContainerWidth] = useState(width - 30)
    const [isInitialized, setIsInitialized] = useState(false)
    const translateX = useRef(new Animated.Value(0)).current
    const scaleX = useRef(new Animated.Value(1)).current
    const indicatorBaseWidth = useRef(1)
    const { theme, language } = useSelector((state) => state.user)
    const animatingRef = useRef(false)
    const lastIndexRef = useRef(state.index)
    const scrollViewRef = useRef(null)
    const [isInteractionComplete, setIsInteractionComplete] = useState(false)
    const fontSizeMap = { sm: 14, md: 16, lg: 18 }

    useEffect(() => {
        InteractionManager.runAfterInteractions(() => {
            setIsInteractionComplete(true)
        })
    }, [])

    // 🧭 计算每个 Tab 的宽度与文字实际位置
    const tabLayouts = useMemo(() => {
        let layouts = {}
        let left = 0
        state.routes.forEach((route) => {
            const textWidth = textWidths[route.key] || 0
            const padding = 16 // 每个 tab 左右 padding
            layouts[route.key] = {
                left,
                width: textWidth,
                padding,
                textLeft: left + padding / 2, // 文字起点位置
                textCenter: left + padding / 2 + textWidth / 2,
                textRight: left + padding / 2 + textWidth,
            }
            left += textWidth + padding
        })
        return layouts
    }, [state.routes, language.id, textWidths])

    const allMeasured = state.routes.every((r) => textWidths[r.key])

    const scrollToTab = useCallback(
        (index, animated = true) => {
            const route = state.routes[index]
            if (!route || !scrollViewRef.current) return
            const layout = tabLayouts[route.key]
            if (!layout) return

            const scrollW = containerWidth
            const targetX = layout.textCenter - scrollW / 2
            const lastRight = tabLayouts[state.routes[state.routes.length - 1].key]?.textRight ?? 0
            const maxScroll = Math.max(0, lastRight - scrollW)
            const clampedX = Math.max(0, Math.min(targetX, maxScroll))

            scrollViewRef.current.scrollTo({ x: clampedX, animated })
        },
        [tabLayouts, containerWidth, state.routes],
    )

    // 🎯 指示器动画：严格匹配文字宽度
    const updateIndicator = useCallback(
        (targetIndex, animated = true) => {
            if (!allMeasured || animatingRef.current) return
            const route = state.routes[targetIndex]
            if (!route || !tabLayouts[route.key]) return

            const { textLeft, width: textWidth } = tabLayouts[route.key]

            // 初始化基准宽度
            if (indicatorBaseWidth.current < textWidth) {
                indicatorBaseWidth.current = textWidth
            }

            const targetScale = textWidth / indicatorBaseWidth.current

            if (animated && isInteractionComplete) {
                animatingRef.current = true
                Animated.parallel([
                    Animated.timing(translateX, {
                        toValue: textLeft,
                        duration: 200,
                        easing: Easing.out(Easing.cubic),
                        useNativeDriver: true,
                    }),
                    Animated.timing(scaleX, {
                        toValue: targetScale,
                        duration: 200,
                        easing: Easing.out(Easing.cubic),
                        useNativeDriver: true,
                    }),
                ]).start(() => {
                    animatingRef.current = false
                })
            } else {
                translateX.setValue(textLeft)
                scaleX.setValue(targetScale)
            }
        },
        [allMeasured, tabLayouts, state.routes, language.id, isInteractionComplete],
    )

    // 初始化指示器
    useEffect(() => {
        if (allMeasured && !isInitialized) {
            updateIndicator(state.index, false)
            scrollToTab(state.index, false)
            setIsInitialized(true)
            lastIndexRef.current = state.index
        }
    }, [allMeasured, isInitialized, state.index, language.id, updateIndicator, scrollToTab])

    // 切换时动画
    useEffect(() => {
        if (isInitialized && lastIndexRef.current !== state.index && allMeasured) {
            lastIndexRef.current = state.index
            updateIndicator(state.index, true)
            setTimeout(() => scrollToTab(state.index, true), 20)
        }
    }, [state.index, isInitialized, allMeasured, language.id, updateIndicator, scrollToTab])

    const onTextLayout = useCallback(
        (routeKey) =>
            ({ nativeEvent }) => {
                const w = nativeEvent.layout.width
                setTextWidths((prev) => (prev[routeKey] === w ? prev : { ...prev, [routeKey]: w }))
            },
        [],
    )

    const styles = StyleSheet.create({
        tabBar: {
            backgroundColor: jsTheme[theme].bgColor,
            borderBottomWidth: 1,
            borderColor: jsTheme[theme].colorBorderLine,
        },
        tabsWrapper: { flexDirection: 'row', position: 'relative' },
        tabItem: { paddingVertical: 12, paddingHorizontal: 8 },
        tabLabel: {
            fontSize: fontSizeMap[textSize],
            color: jsTheme[theme].colorTextSubtle,
            fontWeight: '600',
        },
        activeTabLabel: { color: jsTheme[theme].colorText },
        indicator: {
            position: 'absolute',
            bottom: 0,
            height: 2,
            backgroundColor: jsTheme[theme].colorText,
            transformOrigin: 'left center', // ✅ 从左缩放
        },
        rightFade: {
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: 80, // 渐变宽度，可按需调整
        },
    })

    const onPress = useCallback(
        (route, index, isFocused) => {
            if (animatingRef.current || !isInitialized) return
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
        [navigation, onChange, isInitialized],
    )

    useEffect(() => {
        setTextWidths({})
        indicatorBaseWidth.current = 1
        setIsInitialized(false) // 触发重新初始化（updateIndicator/scrollToTab）
    }, [language.id])

    return (
        <View style={styles.tabBar}>
            <ScrollView
                ref={scrollViewRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.tabsWrapper}
                bounces={false}
                scrollEventThrottle={16}
            >
                {state.routes.map((route, index) => {
                    const { options } = descriptors[route.key]
                    const label = options.tabBarLabel ?? options.title ?? route.name
                    const isFocused = state.index === index
                    return (
                        <TouchableOpacity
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
                        </TouchableOpacity>
                    )
                })}

                {isInitialized && allMeasured && (
                    <Animated.View
                        style={[
                            styles.indicator,
                            {
                                width: indicatorBaseWidth.current,
                                transform: [{ translateX }, { scaleX }],
                            },
                        ]}
                    />
                )}
            </ScrollView>
            <LinearGradient
                pointerEvents="none"
                colors={[
                    `${jsTheme[theme].bgColor}00`, // 背景透明（末尾 00 表示 alpha = 0）
                    `${jsTheme[theme].bgColor}FF`, // 完全不透明
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.rightFade}
            />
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
