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
                // flex: 1,
                height: height - 50,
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
                initialRouteName={tabs && tabs[initialTab] ? tabs[initialTab].title : undefined}
            >
                {tabs && tabs.length > 0 ? (
                    tabs.map((item, index) => (
                        <Tab.Screen
                            name={item.title}
                            key={index}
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

function MyTabBar({ state, descriptors, navigation, onChange, position, textSize, border }) {
    const [textWidths, setTextWidths] = useState({})
    const [containerWidth, setContainerWidth] = useState(width - 30)
    const [isInitialized, setIsInitialized] = useState(false)
    const translateX = useRef(new Animated.Value(0)).current
    const theme = useSelector((state) => state.user.theme)

    const animatingRef = useRef(false)
    const lastIndexRef = useRef(state.index)

    // 使用 InteractionManager 延迟非关键操作
    const [isInteractionComplete, setIsInteractionComplete] = useState(false)
    const fontSizeMap = { sm: 14, md: 16, lg: 18 }
    const scrollViewRef = useRef(null)
    const mountedRef = useRef(true)
    useEffect(() => {
        mountedRef.current = true
        return () => {
            mountedRef.current = false
        }
    }, [])
    const setScrollRef = useCallback((node) => {
        scrollViewRef.current = node
    }, [])
    useEffect(() => {
        const handle = InteractionManager.runAfterInteractions(() => {
            setIsInteractionComplete(true)
        })
        return () => handle.cancel()
    }, [])

    const tabLayouts = React.useMemo(() => {
        let layouts = {}
        let left = 0
        state.routes.forEach((route) => {
            const routeWidth = (textWidths[route.name] || 0) + 16
            layouts[route.key] = {
                left,
                width: routeWidth,
                center: left + routeWidth / 2,
                right: left + routeWidth,
            }
            left += routeWidth
        })
        return layouts
    }, [state.routes, textWidths])

    const allTabWidthsMeasured = state.routes.every((route) => textWidths[route.name])

    // 优化滚动函数

    const scrollToTab = useCallback(
        (index, animated = true) => {
            const route = state.routes[index]
            if (!route) return
            const layout = tabLayouts[route.key]
            if (!layout) return

            // 捕获当下的 ref 引用，避免回调时被置空
            const node = scrollViewRef.current
            if (!node) return

            requestAnimationFrame(() => {
                if (!mountedRef.current) return
                // 再次确认 node 还在、方法还在
                if (!node.scrollTo) return

                const scrollViewWidth = containerWidth
                const targetX = layout.center - scrollViewWidth / 2
                const lastRoute = state.routes[state.routes.length - 1]
                const lastRight = tabLayouts[lastRoute?.key]?.right ?? 0
                const maxScroll = Math.max(0, lastRight - scrollViewWidth)
                const clampedX = Math.max(0, Math.min(targetX, maxScroll))

                node.scrollTo({
                    x: clampedX,
                    animated: animated && isInteractionComplete,
                })
            })
        },
        [tabLayouts, containerWidth, state.routes, isInteractionComplete],
    )

    // 优化指示器动画
    const updateIndicator = useCallback(
        (targetIndex, animated = true) => {
            if (!allTabWidthsMeasured || animatingRef.current) return

            const route = state.routes[targetIndex]
            if (!route || !tabLayouts[route.key]) return

            const { center } = tabLayouts[route.key]
            const indicatorWidth = textWidths[route.name] || 0
            const targetValue = center - indicatorWidth / 2

            // 使用轻量级动画
            if (animated && isInteractionComplete) {
                animatingRef.current = true
                Animated.timing(translateX, {
                    toValue: targetValue,
                    duration: 150, // 更短的动画时间
                    easing: Easing.out(Easing.quad), // 更轻量的缓动函数
                    useNativeDriver: true,
                }).start(() => {
                    animatingRef.current = false
                })
            } else {
                translateX.setValue(targetValue)
                animatingRef.current = false
            }
        },
        [
            allTabWidthsMeasured,
            tabLayouts,
            textWidths,
            translateX,
            state.routes,
            isInteractionComplete,
        ],
    )

    useEffect(() => {
        if (allTabWidthsMeasured && !isInitialized) {
            updateIndicator(state.index, false)
            scrollToTab(state.index, false)
            setIsInitialized(true)
            lastIndexRef.current = state.index
        }
    }, [allTabWidthsMeasured, isInitialized, state.index, updateIndicator, scrollToTab])

    useEffect(() => {
        if (isInitialized && lastIndexRef.current !== state.index && allTabWidthsMeasured) {
            lastIndexRef.current = state.index

            // 使用 setTimeout 延迟动画，确保UI线程空闲
            setTimeout(() => {
                updateIndicator(state.index, true)
                setTimeout(() => {
                    scrollToTab(state.index, true)
                }, 50) // 更短的延迟
            }, 0)
        }
    }, [state.index, isInitialized, allTabWidthsMeasured, updateIndicator, scrollToTab])

    const onTextLayout = useCallback(
        (routeName) =>
            ({ nativeEvent }) => {
                const newWidth = nativeEvent.layout.width
                setTextWidths((prev) => {
                    if (prev[routeName] === newWidth) return prev
                    return { ...prev, [routeName]: newWidth }
                })
            },
        [],
    )

    const onContainerLayout = useCallback(({ nativeEvent }) => {
        setContainerWidth(nativeEvent.layout.width)
    }, [])

    const styles = StyleSheet.create({
        tabBarContainer: {
            backgroundColor: jsTheme[theme].bgColor,
            marginBottom: 10,
            overflow: 'hidden',
        },
        tabsWrapper: {
            flexDirection: 'row',
            position: 'relative',
            minWidth: '100%',
        },
        tabItem: {
            paddingVertical: 12,
            paddingHorizontal: 8,
        },
        tabContent: {
            alignItems: 'center',
        },
        tabLabel: {
            fontSize: fontSizeMap[textSize], // 稍小的字体减少渲染压力
            color: jsTheme[theme].colorTextSubtle,
            fontWeight: '600',
            // lineHeight: 24,
            textAlignVertical: 'bottom',
        },
        activeTabLabel: {
            color: jsTheme[theme].colorText,
            fontWeight: '600',
        },
        indicator: {
            position: 'absolute',
            bottom: 0,
            height: 2,
            backgroundColor: jsTheme[theme].colorText,
            opacity: isInitialized ? 1 : 0,
        },
        rightFade: {
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: 40, // 渐变宽度，可按需调整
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
                // 延迟导航以优先处理动画
                setTimeout(() => {
                    navigation.navigate(route.name)
                    onChange(index, route.name)
                }, 10)
            }
        },
        [navigation, onChange, isInitialized],
    )

    return (
        <View
            style={styles.tabBarContainer}
            onLayout={onContainerLayout}
            className={`${border === 'partial' ? 'border-b border-[--color-background-primary100]' : ''}`}
        >
            <ScrollView
                ref={setScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.tabsWrapper}
                scrollEventThrottle={32} // 降低滚动事件频率
                decelerationRate="fast" // 更快的减速
                bounces={false} // 禁用弹跳效果
            >
                {state.routes.map((route, index) => {
                    const { options } = descriptors[route.key]
                    const label = options.tabBarLabel ?? options.title ?? route.name
                    const isFocused = state.index === index

                    return (
                        <TouchableOpacity
                            key={route.key}
                            accessibilityRole="button"
                            accessibilityState={isFocused ? { selected: true } : {}}
                            onPress={() => onPress(route, index, isFocused)}
                            style={styles.tabItem}
                            activeOpacity={0.7} // 降低点击反馈透明度变化
                        >
                            <View style={styles.tabContent}>
                                <Text
                                    style={[styles.tabLabel, isFocused && styles.activeTabLabel]}
                                    onLayout={onTextLayout(route.name)}
                                    numberOfLines={1}
                                >
                                    {label}
                                </Text>
                            </View>
                        </TouchableOpacity>
                    )
                })}

                {isInitialized && allTabWidthsMeasured && state.routes[state.index] && (
                    <Animated.View
                        style={[
                            styles.indicator,
                            {
                                width: textWidths[state.routes[state.index].name] || 0,
                                transform: [{ translateX }],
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
