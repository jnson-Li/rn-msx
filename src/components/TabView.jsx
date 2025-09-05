// 使用示例
// <TabView
//   tabs={[
//     { title: 'A', component: MyTabA, customProps: { foo: 1, bar: 2 } },
//     { title: 'B', component: MyTabB, customProps: { someData: 'hello' } },
//   ]}
// />
// 或者:
{
    /* <TabView tabs={['A', 'B']}>
    <View>Tab A</View>
    <View>Tab B</View>
</TabView> */
}
import React, { useState, useRef, useEffect } from 'react'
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
} from 'react-native'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'

const Tab = createMaterialTopTabNavigator()
const { width, height } = Dimensions.get('window')

export default function TabView({
    tabs,
    children,
    border = 'none',
    textSize = 'lg',
    onChange = () => {},
    disabledScroll = false,
}) {
    const isObjectTabList = (tabs) => {
        return (
            Array.isArray(tabs) &&
            typeof tabs[0] === 'object' &&
            tabs[0] !== null &&
            'title' in tabs[0]
        )
    }

    return (
        <View
            style={{
                flex: 1,
                width: width - 30,
                borderRadius: 10,
                overflow: 'hidden',
            }}
        >
            <Tab.Navigator
                sceneContainerStyle={{ flex: 1 }}
                tabBar={(props) => <MyTabBar onChange={onChange} {...props} />}
            >
                {tabs && tabs.length > 0 ? (
                    tabs.map((item, index) => (
                        <Tab.Screen
                            name={item.title}
                            key={index}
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
}

function MyTabBar({ state, descriptors, navigation, onChange, position }) {
    const [textWidths, setTextWidths] = useState({})
    const translateX = React.useRef(new Animated.Value(0)).current
    const theme = useSelector((state) => state.user.theme)
    const scrollViewRef = useRef(null)

    // 计算每个tab的位置和宽度
    const tabLayouts = React.useMemo(() => {
        let layouts = {}
        let left = 0
        state.routes.forEach((route) => {
            const routeWidth = textWidths[route.name] || 0
            layouts[route.key] = {
                left,
                width: routeWidth,
                center: left + routeWidth / 2,
            }
            left += routeWidth + 30 // 嵌套的Tab间距小一些
        })
        return layouts
    }, [state.routes, textWidths])

    // 滚动到当前Tab
    useEffect(() => {
        if (!scrollViewRef.current || !tabLayouts[state.routes[state.index]?.key]) return
        const { left } = tabLayouts[state.routes[state.index].key]
        // console.log('[ left ] >', tabLayouts[state.routes[state.index].key])
        scrollViewRef.current.scrollTo({
            x: left - 20,
            animated: true,
        })
    }, [state.index, tabLayouts])

    React.useEffect(() => {
        const route = state.routes[state.index]
        if (!route || !tabLayouts[route.key]) return

        const { center } = tabLayouts[route.key]
        const indicatorWidth = textWidths[route.name] || 0

        Animated.timing(translateX, {
            toValue: center - indicatorWidth / 2,
            duration: 250,
            easing: Easing.bezier(0.25, 0.46, 0.45, 0.94),
            useNativeDriver: true,
        }).start()
    }, [state.index, tabLayouts])

    const onTextLayout =
        (routeName) =>
        ({ nativeEvent }) => {
            setTextWidths((prev) => ({
                ...prev,
                [routeName]: nativeEvent.layout.width,
            }))
        }

    const styles = StyleSheet.create({
        tabBarContainer: {
            backgroundColor: jsTheme[theme].bgColor,
            marginBottom: 10, // 嵌套的Tab不需要底部间距
        },
        tabsWrapper: {
            flexDirection: 'row',
            position: 'relative',
        },
        tabItem: {
            paddingVertical: 12,
            paddingRight: 30,
        },
        tabContent: {
            alignItems: 'center',
        },
        tabLabel: {
            fontSize: 18,
            color: jsTheme[theme].colorTextSubtle,
            fontWeight: '600',
            lineHeight: 24,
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
        },
    })

    return (
        <View style={styles.tabBarContainer}>
            <ScrollView
                ref={scrollViewRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.tabsWrapper}
            >
                {state.routes.map((route, index) => {
                    const { options } = descriptors[route.key]
                    const label = options.tabBarLabel ?? options.title ?? route.name
                    const isFocused = state.index === index

                    const onPress = () => {
                        const event = navigation.emit({
                            type: 'tabPress',
                            target: route.key,
                            canPreventDefault: true,
                        })

                        if (!isFocused && !event.defaultPrevented) {
                            navigation.navigate(route.name)
                            onChange(index, route.name)
                        }
                    }

                    return (
                        <TouchableOpacity
                            key={route.key}
                            accessibilityRole="button"
                            accessibilityState={isFocused ? { selected: true } : {}}
                            onPress={onPress}
                            style={styles.tabItem}
                        >
                            <View style={styles.tabContent}>
                                <Text
                                    style={[styles.tabLabel, isFocused && styles.activeTabLabel]}
                                    onLayout={onTextLayout(route.name)}
                                >
                                    {label}
                                </Text>
                            </View>
                        </TouchableOpacity>
                    )
                })}
                {/* 下划线指示器 */}
                {state.routes[state.index] && (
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
        </View>
    )
}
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
