import React, { useState, useEffect } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    runOnJS,
    useDerivedValue,
    useAnimatedGestureHandler,
} from 'react-native-reanimated'
import { PanGestureHandler } from 'react-native-gesture-handler'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'

const StepSelector = ({
    steps = ['1%', '25%', '50%', '75%', '100%'],
    onStepChange,
    onValueChange,
}) => {
    const theme = useSelector((state) => state.user.theme)
    const [trackWidth, setTrackWidth] = useState(0)
    const dotSize = 13
    const trackHeight = 2
    const stepSpacing = trackWidth > 0 ? (trackWidth - dotSize) / (steps.length - 1) : 0
    const translateX = useSharedValue(dotSize / 2)
    const [currentStep, setCurrentStep] = useState(null)

    // 实时计算百分比（用于自由滑动时的回调）
    useDerivedValue(() => {
        // if (onValueChange) {
        //     const percent =
        //         trackWidth > dotSize ? (translateX.value - dotSize / 2) / (trackWidth - dotSize) : 0
        //     runOnJS(onValueChange)(Math.min(1, Math.max(0, percent)))
        // }
        if (onValueChange && trackWidth > dotSize) {
            const percent = (translateX.value - dotSize / 2) / (trackWidth - dotSize)
            const clampedPercent = Math.min(1, Math.max(0, percent))
            let leverageValue = Math.round(clampedPercent * 100)
            leverageValue = Math.max(1, leverageValue) // 关键修复：最小值为 1
            runOnJS(onValueChange)(leverageValue)
        }
    }, [translateX, trackWidth])

    // 合并点击和拖动手势
    const gestureHandler = useAnimatedGestureHandler({
        onStart: (event, ctx) => {
            ctx.isTap = true
            ctx.startX = event.x

            // 点击时立即吸附到最近的点
            if (ctx.isTap && trackWidth > 0) {
                const percent = Math.min(1, Math.max(0, event.x / trackWidth))
                const closestIdx = Math.round(percent * (steps.length - 1))
                const targetX = dotSize / 2 + closestIdx * stepSpacing
                const leverageValue = parseInt(steps[closestIdx]) // "1%" -> 1

                translateX.value = withTiming(targetX, { duration: 200 })
                runOnJS(setCurrentStep)(closestIdx)
                if (onStepChange) runOnJS(onStepChange)(leverageValue)
            }
        },
        onActive: (event, ctx) => {
            // 检测是否有拖动（移动超过阈值）
            if (Math.abs(event.translationX) > 5) {
                ctx.isTap = false

                // 拖动时平滑跟随手指
                const newX = ctx.startX + event.translationX
                translateX.value = Math.max(dotSize / 2, Math.min(trackWidth - dotSize / 2, newX))
            }
        },
        onEnd: (event, ctx) => {
            if (!ctx.isTap) {
                // 拖动结束时，可以决定是否要吸附
                // 这里保持不吸附，只更新当前步骤
                const currentX = translateX.value
                const percent = (currentX - dotSize / 2) / (trackWidth - dotSize)
                const closestIdx = Math.round(percent * (steps.length - 1))

                runOnJS(setCurrentStep)(closestIdx)
                if (onStepChange) runOnJS(onStepChange)(closestIdx)
            }
            // 点击情况已经在onStart处理，这里不需要额外处理
        },
    })

    // 初始化定位到 1%
    useEffect(() => {
        if (trackWidth > 0) {
            translateX.value = dotSize / 2
        }
    }, [trackWidth])
    const thumbStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        left: translateX.value - dotSize / 2,
        top: 30 - dotSize / 2 + trackHeight / 2, // 让滑块居中在线上
        borderColor: jsTheme[theme].colorText,
    }))

    const highlightStyle = useAnimatedStyle(() => ({
        width: translateX.value,
    }))

    return (
        <View style={styles.container} onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}>
            <PanGestureHandler onGestureEvent={gestureHandler}>
                <Animated.View style={{ width: '100%', height: 60 }}>
                    {/* 轨道背景 */}
                    <View
                        style={{
                            position: 'absolute',
                            backgroundColor: jsTheme[theme].colorTextSubtleWeak,
                            top: 30,
                            left: dotSize / 2,
                            width: trackWidth - dotSize,
                            height: trackHeight,
                            borderRadius: trackHeight / 2,
                        }}
                    />
                    {/* 高亮线 */}
                    <Animated.View
                        style={[
                            {
                                position: 'absolute',
                                backgroundColor: jsTheme[theme].colorText,
                                top: 30,
                                left: dotSize / 2,
                                height: trackHeight,
                                borderRadius: trackHeight / 2,
                            },
                            highlightStyle,
                        ]}
                    />
                    {/* 分段点 */}
                    <View style={styles.stepsContainer}>
                        {steps.map((_, idx) => (
                            <View
                                key={idx}
                                style={{
                                    position: 'absolute',
                                    top: 30 - dotSize / 2 + trackHeight / 2,
                                    left: idx * stepSpacing,
                                    width: dotSize,
                                    height: dotSize,
                                    borderRadius: dotSize / 2,
                                    borderWidth: 1,
                                    borderColor: jsTheme[theme].colorTextSubtleWeak,
                                    backgroundColor: jsTheme[theme].bgColor,
                                    zIndex: 2,
                                }}
                            />
                        ))}
                        {/* 滑块 */}
                        <Animated.View style={[styles.thumb, thumbStyle]}>
                            <View style={styles.thumbInner} />
                        </Animated.View>
                    </View>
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
                            position: 'absolute',
                            left: idx * stepSpacing + dotSize / 2 - 16,
                            width: 35,
                            textAlign: 'center',
                        }}
                        className={
                            idx == currentStep
                                ? 'text-[--color-text]'
                                : 'text-[--color-text-subtle]'
                        }
                    >
                        {step}
                    </Text>
                ))}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        height: 60,
        justifyContent: 'center',
        display: 'flex',
        alignItems: 'center',
    },
    stepsContainer: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        left: 0,
        top: 0,
    },
    thumb: {
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: '#fff',
        borderWidth: 2,
        zIndex: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    thumbInner: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
})

export default StepSelector
