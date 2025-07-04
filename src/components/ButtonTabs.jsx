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
        black: '--color-text',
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
                className={`bg-[--color-background-primary100] mt-[12px] mb-[8px] p-2 rounded-[4] ${className}`}
            >
                <View className="relative flex-row py-2 overflow-hidden">
                    <Animated.View
                        className={`absolute top-0 bottom-0 rounded-[4] w-1/2 bg-[${ButtonbgColorMap[type]}]`}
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
                            className={`'py-2 px-3 items-center rounded-[4]',
                            w-[${tabWidthPercent}%],
                            selected === i ? 'z-10' : ''`}
                            onPress={() => handlePress(i)}
                            style={{ width: `${tabWidthPercent}%` }}
                        >
                            <Text
                                className={
                                    selected === i
                                        ? 'text-[--color-text-white]'
                                        : 'text-[--color-text-subtle]'
                                }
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
