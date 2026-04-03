/**
 * TopTabs 组件 - 顶部标签页组件
 *
 * @param {Array} tabs - 标签页标题数组，例如 ['标签1', '标签2', '标签3']
 * @param {Array} children - 子组件数组，对应每个标签页的内容
 * @param {number} initial - 初始激活的标签页索引，默认为 0
 * @param {ReactNode} rightChildren - 右侧额外内容，可选
 * @param {Function} onChange - 标签页切换时的回调函数，参数为当前激活的索引
 * @param {boolean} shouldAnimate - 是否启用动画效果，默认为 true
 * @param {string} border - 边框样式，支持 'none' | 'partial' | 'full'，默认为 'none'
 * @param {string} className - 容器的自定义样式类名
 * @param {string} topTabsText - 标签文字的样式类名，默认为 'text-[18px]'
 * @param {boolean} keepMounted - 为 true 时所有子面板保持挂载，仅切换显隐，避免切换时卸载重挂载
 */
import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
    View,
    Text,
    Pressable,
    // Animated,
    StyleSheet,
    ScrollView,
    findNodeHandle,
    UIManager,
} from 'react-native'
import { useSelector } from 'react-redux'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
const TopTabs = ({
    tabs = [],
    children = [],
    initial = 0,
    rightChildren,
    onChange,
    shouldAnimate = true,
    underLine = true,
    paddingBottom = 0,
    border = 'none', // 支持 'none' | 'partial' | 'full'
    keepMounted = false,
    ...props
}) => {
    const theme = useSelector((state) => state.user.theme)
    const [activeIndex, setActiveIndex] = useState(Math.min(initial, tabs.length - 1))
    const [containerLayouts, setContainerLayouts] = useState(
        Array(tabs.length).fill({ x: 0, width: 0 }),
    )
    const [textLayouts, setTextLayouts] = useState(Array(tabs.length).fill({ x: 0, width: 0 }))

    // const underlineLeft = useRef(new Animated.Value(0)).current
    // const underlineWidth = useRef(new Animated.Value(0)).current

    // 替换为 shared values
    const underlineLeft = useSharedValue(0)
    const underlineWidth = useSharedValue(0)
    const scrollViewRef = useRef()
    const textRefs = useRef(tabs.map(() => React.createRef()))
    const isFirstRender = useRef(true)

    const handlePress = useCallback(
        (index) => {
            setActiveIndex(index)
            onChange?.(index)
        },
        [onChange],
    )

    // 计算 text 的位置相对于 scrollView，用于下划线对齐
    useEffect(() => {
        const scrollViewNode = findNodeHandle(scrollViewRef.current)
        if (!scrollViewNode) return

        textRefs.current.forEach((ref, index) => {
            const nodeHandle = findNodeHandle(ref.current)
            if (!nodeHandle) return

            UIManager.measureLayout(
                nodeHandle,
                scrollViewNode,
                () => {},
                (x, y, width, height) => {
                    setTextLayouts((prev) => {
                        const next = [...prev]
                        next[index] = { x, width }
                        return next
                    })
                },
            )
        })
    }, [tabs])

    useEffect(() => {
        const { x, width } = textLayouts[activeIndex] || {}
        if (x != null && width) {
            if (isFirstRender.current) {
                underlineLeft.value = x
                underlineWidth.value = width
                isFirstRender.current = false
            } else {
                // Animated.parallel([
                //     Animated.timing(underlineLeft, {
                //         toValue: x,
                //         duration: 300,
                //         useNativeDriver: false,
                //     }),
                //     Animated.timing(underlineWidth, {
                //         toValue: width,
                //         duration: 300,
                //         useNativeDriver: false,
                //     }),
                // ]).start()
                const animateUnderline = (x, width) => {
                    underlineLeft.value = withTiming(x, { duration: 300 })
                    underlineWidth.value = withTiming(width, { duration: 300 })
                }
                animateUnderline(x, width)
                // } else {
                //     underlineLeft.setValue(x)
                //     underlineWidth.setValue(width)
            }
        }
    }, [activeIndex, textLayouts, shouldAnimate])

    useEffect(() => {
        if (scrollViewRef.current && containerLayouts[activeIndex]) {
            scrollViewRef.current.scrollTo({
                x: Math.max(containerLayouts[activeIndex].x - 40, 0),
                animated: true,
            })
        }
    }, [activeIndex, containerLayouts])
    const underlineStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        bottom: 0,
        left: underlineLeft.value,
        width: underlineWidth.value,
        height: 2,
        backgroundColor: theme === 'light' ? '#000' : '#fff',
    }))
    return (
        <>
            <View
                className={`flex-row items-center justify-between${
                    border === 'full' ? 'border-b border-[--color-background-primary100]' : ''
                } ${props.className || ''}`}
            >
                <ScrollView
                    ref={scrollViewRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={[
                        styles.contentContainer,
                        { paddingVertical: paddingBottom || 10 },
                    ]}
                    className={`relative ${border === 'partial' ? 'border-b border-[--color-background-primary100]' : ''}`}
                >
                    {tabs.map((tab, index) => (
                        <Pressable
                            key={index}
                            onPress={() => handlePress(index)}
                            onLayout={(e) => {
                                const { x, width } = e.nativeEvent.layout
                                setContainerLayouts((prev) => {
                                    const updated = [...prev]
                                    updated[index] = { x, width }
                                    return updated
                                })
                            }}
                            style={{
                                paddingBottom: paddingBottom || 10,
                                paddingLeft: index === 0 ? 0 : 10, //  只移除第一个的左边距
                                paddingRight: 10,
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <View ref={textRefs.current[index]}>
                                <Text
                                    className={`font-bold ${props.topTabsText || 'text-[18px]'} ${
                                        activeIndex === index
                                            ? 'text-[--color-text]'
                                            : 'text-[--color-text-subtle]'
                                    }`}
                                >
                                    {tab}
                                </Text>
                            </View>
                        </Pressable>
                    ))}
                    {underLine && <Animated.View style={[underlineStyle]} />}
                </ScrollView>
                {rightChildren && <>{rightChildren}</>}
            </View>
            <View className="flex-1 mt-4">
                {keepMounted
                    ? React.Children.map(React.Children.toArray(children), (child, index) => (
                          <View
                              key={index}
                              collapsable={false}
                              style={{
                                  flex: index === activeIndex ? 1 : 0,
                                  width: '100%',
                                  display: index === activeIndex ? 'flex' : 'none',
                              }}
                          >
                              {child}
                          </View>
                      ))
                    : children[activeIndex] || null}
            </View>
        </>
    )
}

const styles = StyleSheet.create({
    contentContainer: {
        paddingVertical: 8,
        paddingLeft: 0,
        flexDirection: 'row',
        alignItems: 'center',
    },
})

export default TopTabs
