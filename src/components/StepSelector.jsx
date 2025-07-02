import React, { useState } from 'react'
import { View, Text, Pressable, Dimensions, StyleSheet } from 'react-native'
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    runOnJS,
    useDerivedValue,
    useAnimatedGestureHandler,
} from 'react-native-reanimated'
import { PanGestureHandler } from 'react-native-gesture-handler'

const StepSelector = ({
    steps = ['1%', '25%', '50%', '75%', '100%'],
    onStepChange,
    onValueChange,
}) => {
    const [trackWidth, setTrackWidth] = useState(0)
    const dotSize = 13
    const trackHeight = 2

    const stepSpacing = trackWidth > 0 ? (trackWidth - dotSize) / (steps.length - 1) : 0

    const translateX = useSharedValue(dotSize / 2)

    // 实时监听滑块位置
    useDerivedValue(() => {
        if (onValueChange) {
            // percent: 0~1
            const percent =
                trackWidth > dotSize && steps.length > 1
                    ? Math.min(
                          1,
                          Math.max(0, (translateX.value - dotSize / 2) / (trackWidth - dotSize)),
                      )
                    : 0
            runOnJS(onValueChange)(percent)
        }
    }, [translateX, trackWidth])

    // 拖动手势
    // const gestureHandler = useAnimatedGestureHandler({
    //     onStart: (_, ctx) => {
    //         ctx.startX = translateX.value
    //     },
    //     onActive: (event, ctx) => {
    //         // 限制滑块中心在轨道范围内
    //         translateX.value = Math.min(
    //             Math.max(ctx.startX + event.translationX, dotSize / 2),
    //             trackWidth - dotSize / 2,
    //         )
    //     },
    //     onEnd: () => {
    //         // 吸附到最近分段点
    //         const idx = Math.round((translateX.value - dotSize / 2) / stepSpacing)
    //         if (onStepChange) runOnJS(onStepChange)(idx)
    //     },
    // })
    const gestureHandler = useAnimatedGestureHandler({
        onStart: (_, ctx) => {
            ctx.startX = translateX.value
        },
        onActive: (event, ctx) => {
            translateX.value = Math.min(
                Math.max(ctx.startX + event.translationX, dotSize / 2),
                trackWidth - dotSize / 2,
            )
        },
        onEnd: (event) => {
            const currentPos = translateX.value - dotSize / 2
            const percent = currentPos / (trackWidth - dotSize)
            const stepPercent = 1 / (steps.length - 1)
            const closestIdx = Math.round(percent / stepPercent)
            const safeIdx = Math.max(0, Math.min(closestIdx, steps.length - 1))
            const targetX = dotSize / 2 + safeIdx * stepSpacing
            translateX.value = withTiming(targetX, { duration: 200 })
            if (onStepChange) runOnJS(onStepChange)(safeIdx)
        },
    })

    // 点击分段
    const handlePress = (idx) => {
        translateX.value = withTiming(dotSize / 2 + idx * stepSpacing)
        if (onStepChange) onStepChange(idx)
    }

    const thumbStyle = useAnimatedStyle(() => ({
        left: translateX.value - dotSize / 2,
    }))

    const highlightStyle = useAnimatedStyle(() => ({
        width: translateX.value,
    }))

    return (
        <View className="w-full" onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}>
            <View className="h-[60] justify-center">
                {/* 背景线 */}
                <View
                    className={`absolute  bg-[--color-text-subtle-weak] top-[30]`}
                    style={{
                        width: trackWidth - dotSize / 2,
                        height: trackHeight,
                        left: dotSize / 3,
                    }}
                />
                {/* 高亮线 */}
                <Animated.View
                    style={[
                        {
                            height: trackHeight,
                            width: trackWidth - dotSize / 2,
                            left: dotSize / 3,
                        },
                        highlightStyle,
                    ]}
                    className="absolute bg-[--color-text] top-[30]"
                />
                {/* 分段点 */}
                <View
                    style={{
                        width: trackWidth,
                        top: 30 - dotSize / 2,
                    }}
                    className="absolute left-0 flex-start flex-direction-row "
                >
                    {steps.map((step, idx) => (
                        <Pressable
                            key={idx}
                            style={{
                                position: 'absolute',
                                left: dotSize / 2 + idx * stepSpacing - dotSize / 2,
                            }}
                            onPress={() => handlePress(idx)}
                        >
                            <View
                                style={[
                                    {
                                        width: dotSize,
                                        height: dotSize,
                                        borderWidth: 2,
                                    },
                                ]}
                                className="border-[--color-text-subtle-weak] rounded-full border-2 bg-[#fff] flex items-center justify-center"
                            />
                        </Pressable>
                    ))}
                </View>
                {/* 滑块 */}
                <PanGestureHandler onGestureEvent={gestureHandler}>
                    <Animated.View
                        style={[
                            {
                                position: 'absolute',
                                top: 30 - dotSize / 2,
                                zIndex: 10,
                            },
                            thumbStyle,
                        ]}
                    >
                        <View
                            style={{
                                width: dotSize,
                                height: dotSize,
                                borderRadius: dotSize / 2,
                                borderWidth: 2,
                            }}
                            className=" border-[--color-text] bg-[--bg-color]"
                        />
                    </Animated.View>
                </PanGestureHandler>
                {/* 分段文本 */}
                <View
                    style={{
                        width: trackWidth,
                        top: 30 + dotSize / 2 + 8,
                    }}
                    className="absolute left-0 flex-row justify-start"
                >
                    {steps.map((step, idx) => (
                        <Text
                            key={idx}
                            style={{
                                left: dotSize / 2 + idx * stepSpacing - 16,
                                width: 32,
                            }}
                            className="absolute text-[--color-text-subtle] text-[12px] font-[400] text-center"
                        >
                            {step}
                        </Text>
                    ))}
                </View>
            </View>
        </View>
    )
}

export default StepSelector
