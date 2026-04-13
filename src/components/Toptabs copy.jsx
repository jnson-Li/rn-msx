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
 *
 * TopTabsBar - 仅顶部标签条（与 TopTabs 同款样式），内容由父组件自行渲染，适合「假切换」单面板场景
 */
import React, { useState, useRef, useEffect, useCallback } from 'react'
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native'
import { useSelector } from 'react-redux'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'

export const TopTabsBar = ({
    tabs = [],
    activeIndex = 0,
    onChange,
    shouldAnimate = true,
    underLine = true,
    paddingBottom = 0,
    border = 'none',
    className = '',
    topTabsText = 'text-[18px]',
    rightChildren,
}) => {
    const theme = useSelector((state) => state.user.theme)
    /** 每个 tab 的 Pressable 在 ScrollView 内容坐标系中的 { x, width } */
    const containerLayoutsRef = useRef([])
    /** 每个 tab 内文字外包 View 相对自身 Pressable 的 { x, width } */
    const textLayoutsRef = useRef([])
    const scrollViewRef = useRef(null)
    const isFirstRender = useRef(true)
    /** null：尚未与 props 对齐；用于区分「首屏」与「仅父组件改 activeIndex」 */
    const prevActiveIndexRef = useRef(null)

    const underlineLeft = useSharedValue(0)
    const underlineWidth = useSharedValue(0)

    const updateUnderline = useCallback((index, animate) => {
        const container = containerLayoutsRef.current[index]
        const text = textLayoutsRef.current[index]
        if (!container || !text || text.width == null || text.width <= 0) return

        const x = container.x + text.x
        const width = text.width

        if (!animate || isFirstRender.current) {
            underlineLeft.value = x
            underlineWidth.value = width
            isFirstRender.current = false
        } else {
            underlineLeft.value = withTiming(x, { duration: 300 })
            underlineWidth.value = withTiming(width, { duration: 300 })
        }
        // underlineLeft / underlineWidth 为 Reanimated 稳定 ref，不必列入依赖
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const scrollToTab = useCallback((index) => {
        const container = containerLayoutsRef.current[index]
        if (scrollViewRef.current && container) {
            scrollViewRef.current.scrollTo({
                x: Math.max(container.x - 40, 0),
                animated: true,
            })
        }
    }, [])

    const handlePress = useCallback(
        (index) => {
            updateUnderline(index, shouldAnimate)
            scrollToTab(index)
            prevActiveIndexRef.current = index
            onChange?.(index)
        },
        [onChange, scrollToTab, shouldAnimate, updateUnderline],
    )

    // 父组件仅改 activeIndex（非点击 TopTabsBar）时同步下划线与滚动
    useEffect(() => {
        if (prevActiveIndexRef.current === null) {
            prevActiveIndexRef.current = activeIndex
            return
        }
        if (prevActiveIndexRef.current !== activeIndex) {
            prevActiveIndexRef.current = activeIndex
            updateUnderline(activeIndex, shouldAnimate)
            scrollToTab(activeIndex)
        }
    }, [activeIndex, shouldAnimate, scrollToTab, updateUnderline])

    const tabsKey = tabs.join('\u0001')
    useEffect(() => {
        isFirstRender.current = true
        const index = activeIndex
        requestAnimationFrame(() => {
            updateUnderline(index, false)
        })
        // 仅 tabs 变化时重置首帧；不把 activeIndex 列入依赖，避免每次换 tab 都当成首帧
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tabsKey, updateUnderline])

    const underlineStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        bottom: 0,
        left: underlineLeft.value,
        width: underlineWidth.value,
        height: 2,
    }))

    const underlineColor = theme === 'light' ? '#000' : '#fff'

    return (
        <View
            className={`flex-row items-center justify-between${
                border === 'full' ? ' border-b border-[--color-background-primary100]' : ''
            } ${className}`}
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
                            containerLayoutsRef.current[index] = { x, width }
                            if (index === activeIndex) {
                                updateUnderline(activeIndex, false)
                            }
                        }}
                        style={{
                            paddingBottom: paddingBottom || 10,
                            paddingLeft: index === 0 ? 0 : 10,
                            paddingRight: 10,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <View
                            collapsable={false}
                            onLayout={(e) => {
                                const { x, width } = e.nativeEvent.layout
                                textLayoutsRef.current[index] = { x, width }
                                if (index === activeIndex) {
                                    updateUnderline(activeIndex, false)
                                }
                            }}
                        >
                            <Text
                                className={`font-bold ${topTabsText} ${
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
                {underLine && (
                    <Animated.View style={[underlineStyle, { backgroundColor: underlineColor }]} />
                )}
            </ScrollView>
            {rightChildren && <>{rightChildren}</>}
        </View>
    )
}

const TopTabs = ({
    tabs = [],
    children = [],
    initial = 0,
    rightChildren,
    onChange,
    shouldAnimate = true,
    underLine = true,
    paddingBottom = 0,
    border = 'none',
    keepMounted = false,
    ...props
}) => {
    const [activeIndex, setActiveIndex] = useState(Math.min(initial, tabs.length - 1))

    const handlePress = useCallback(
        (index) => {
            setActiveIndex(index)
            onChange?.(index)
        },
        [onChange],
    )

    return (
        <>
            <TopTabsBar
                tabs={tabs}
                activeIndex={activeIndex}
                onChange={handlePress}
                shouldAnimate={shouldAnimate}
                underLine={underLine}
                paddingBottom={paddingBottom}
                border={border}
                className={props.className || ''}
                topTabsText={props.topTabsText || 'text-[18px]'}
                rightChildren={rightChildren}
            />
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
