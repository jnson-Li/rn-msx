/**
 * ButtonTabs 组件 - 可切换的按钮标签组件
 *
 * 功能描述：
 * 这是一个带有动画效果的标签切换组件，支持自定义样式和回调函数。
 * 当用户点击不同的标签时，会显示对应的内容并触发动画效果。
 *
 * @param {Array} options - 按钮文字数组，定义每个标签显示的文本
 * @param {ReactNode} children - 子组件，可以是单个组件或组件数组
 *                           - 如果是数组，会根据选中的标签索引显示对应内容
 *                           - 如果是单个组件，会始终显示该组件
 * @param {number} initial - 初始选中的标签索引，默认为 0（第一个标签）
 * @param {Function} onChange - 标签切换时的回调函数，参数为选中的标签索引
 * @param {string} type - 按钮类型，影响选中状态的背景颜色
 *                      - 'green': 绿色主题（上涨色）
 *                      - 'red': 红色主题（下跌色）
 *                      - 'black': 黑色主题（普通文本色）
 *                      - 'disable': 禁用主题（背景色）
 * @param {string} className - 外层容器的自定义 CSS 类名，用于样式定制
 *
 * 使用示例：
 * <ButtonTabs
 *   options={['标签1', '标签2', '标签3']}
 *   type="green"
 *   onChange={(index) => console.log('选中:', index)}
 * >
 *   <View>内容1</View>
 *   <View>内容2</View>
 *   <View>内容3</View>
 * </ButtonTabs>
 */

import React, { useState } from 'react'
import { View, Pressable, Text } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated'

export default function ButtonTabs({
    options = [], // 按钮文字
    children,
    initial = 0, // 初始选中
    onChange,
    type = 'green', // 按钮类型
    className = '', // 外层自定义 class
}) {
    const [selected, setSelected] = useState(initial)
    const sliderX = useSharedValue(initial)
    const tabCount = options.length
    const tabWidthPercent = 100 / tabCount

    const ButtonbgColorMap = {
        green: '--color-text-up',
        red: '--color-text-down',
        black: '#000',
        disable: '--color-background-primary100',
    }
    const handlePress = (i) => {
        if (selected === i) return
        setSelected(i)
        sliderX.value = withSpring(i, { damping: 18, stiffness: 150 })
        onChange?.(i)
    }

    const animatedSliderStyle = useAnimatedStyle(() => ({
        left: `${sliderX.value * tabWidthPercent}%`,
    }))

    return (
        <>
            <View
                className={`p-2 bg-[--color-background-primary100] mt-[12px] mb-[8px] rounded-[4] ${className}`}
            >
                <View className="relative flex-row py-2 overflow-hidden">
                    <Animated.View
                        className={`absolute top-0 bottom-0 w-1/2 rounded-[4] bg-[${ButtonbgColorMap[type]}]`}
                        style={[
                            {
                                width: `${tabWidthPercent}%`,
                            },
                            animatedSliderStyle,
                        ]}
                    />
                    {options.map((text, i) => (
                        <Pressable
                            key={text}
                            className={`'items-center px-3 py-2 rounded-[4]',
                            w-[${tabWidthPercent}%],
                            selected === i ? 'z-10' : ''`}
                            onPress={() => handlePress(i)}
                            style={{ width: `${tabWidthPercent}%` }}
                        >
                            <Text
                                className={`text-center font-medium  ${
                                    selected === i
                                        ? 'text-[--color-text-white]'
                                        : 'text-[--color-text-subtle]'
                                }`}
                            >
                                {text}
                            </Text>
                        </Pressable>
                    ))}
                </View>
            </View>
            <View className="mt-1">{Array.isArray(children) ? children[selected] : children}</View>
        </>
    )
}
