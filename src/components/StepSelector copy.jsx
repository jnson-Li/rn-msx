import React, { useState, useEffect, useRef } from 'react'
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
    value,
    defaultValue = 1,
    onStepChange,
    onValueChange,
    disabled = false,
    trackHeight = 2,
    dotSize = 13,
    thumbSize = 14,
    activeColor,
    inactiveColor,
    style,
    textStyle,
    accessibilityLabel = 'Step selector',
}) => {
    const theme = useSelector((state) => state.user.theme)
    const [trackWidth, setTrackWidth] = useState(0)
    const [currentStep, setCurrentStep] = useState(0)
    const isInitializing = useRef(true)

    const translateX = useSharedValue(0)
    const stepSpacing = trackWidth > 0 ? (trackWidth - dotSize) / (steps.length - 1) : 0

    // 处理颜色
    const colors = {
        active: activeColor || jsTheme[theme].colorText,
        inactive: inactiveColor || jsTheme[theme].colorTextSubtleWeak,
        thumbBg: jsTheme[theme].bgColor,
    }

    // 实时值计算
    useDerivedValue(() => {
        if (!trackWidth || disabled || !onValueChange) return

        const percent = (translateX.value - dotSize / 2) / (trackWidth - dotSize)
        const clampedPercent = Math.min(1, Math.max(0, percent))
        const leverageValue = Math.max(1, Math.round(clampedPercent * 100))

        runOnJS(onValueChange)(leverageValue)
    }, [translateX, trackWidth])

    // 初始化定位
    useEffect(() => {
        if (trackWidth > 0) {
            const stepValues = steps.map((step) => {
                const value =
                    typeof step === 'string' ? parseInt(step.replace('%', ''), 10) : step.value
                return value
            })

            const initialValue = value !== undefined ? value : defaultValue

            // 找到最接近的步骤
            let closestIdx = stepValues.reduce(
                (prev, curr, i) =>
                    Math.abs(curr - initialValue) < Math.abs(stepValues[prev] - initialValue)
                        ? i
                        : prev,
                0,
            )

            setCurrentStep(closestIdx)
            const targetX = dotSize / 2 + closestIdx * stepSpacing
            translateX.value = withTiming(targetX, { duration: 200 })

            isInitializing.current = false
        }
    }, [trackWidth, value, defaultValue])

    // 手势处理
    const gestureHandler = useAnimatedGestureHandler({
        onStart: (event, ctx) => {
            'worklet'
            if (disabled || trackWidth === 0) return

            // 立即更新到触摸位置（即时反馈）
            const rawX = Math.max(dotSize / 2, Math.min(trackWidth - dotSize / 2, event.x))
            translateX.value = rawX

            // 记录初始状态
            ctx.startX = rawX
            ctx.startTime = Date.now()
            ctx.shouldSnap = true // 默认需要吸附

            // 立即计算并高亮最近节点
            const percent = (rawX - dotSize / 2) / (trackWidth - dotSize)
            const closestIdx = Math.round(percent * (steps.length - 1))
            runOnJS(setCurrentStep)(closestIdx)
        },
        onActive: (event, ctx) => {
            'worklet'
            if (disabled || trackWidth === 0) return

            // 如果移动超过8px或时间超过300ms，取消吸附
            if (
                ctx.shouldSnap &&
                (Math.abs(event.translationX) > 8 || Date.now() - ctx.startTime > 300)
            ) {
                ctx.shouldSnap = false
            }

            // 自由拖动
            const newX = ctx.startX + event.translationX
            translateX.value = Math.max(dotSize / 2, Math.min(trackWidth - dotSize / 2, newX))
        },
        onEnd: (event, ctx) => {
            'worklet'
            if (disabled || trackWidth === 0) return

            const currentX = translateX.value
            const percent = (currentX - dotSize / 2) / (trackWidth - dotSize)
            const closestIdx = Math.round(percent * (steps.length - 1))

            if (ctx.shouldSnap) {
                // 点击吸附处理
                const targetX = dotSize / 2 + closestIdx * stepSpacing
                translateX.value = withTiming(targetX, {
                    duration: 200,
                })

                // 触发回调
                if (onStepChange) {
                    const step = steps[closestIdx]
                    const value =
                        typeof step === 'string' ? parseInt(step.replace('%', ''), 10) : step.value
                    runOnJS(onStepChange)(value)
                }
            } else {
                // 拖动结束处理
                runOnJS(setCurrentStep)(closestIdx)
            }
        },
    })
    // 动画样式
    const thumbStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        left: translateX.value - thumbSize / 2,
        top: 30 - thumbSize / 2 + trackHeight / 2,
        width: thumbSize,
        height: thumbSize,
        borderRadius: thumbSize / 2,
        backgroundColor: colors.thumbBg,
        borderWidth: 2,
        borderColor: disabled ? colors.inactive : colors.active,
        zIndex: 10,
    }))

    const highlightStyle = useAnimatedStyle(() => ({
        width: translateX.value,
        height: trackHeight,
        backgroundColor: disabled ? colors.inactive : colors.active,
        borderRadius: trackHeight / 2,
    }))

    return (
        <View
            style={[styles.container, style]}
            onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
            accessibilityLabel={accessibilityLabel}
        >
            <PanGestureHandler onGestureEvent={gestureHandler} enabled={!disabled}>
                <Animated.View style={{ width: '100%', height: 60 }}>
                    {/* 轨道背景 */}
                    <View
                        style={{
                            position: 'absolute',
                            backgroundColor: colors.inactive,
                            top: 30,
                            left: dotSize / 2,
                            width: trackWidth - dotSize,
                            height: trackHeight,
                            borderRadius: trackHeight / 2,
                            opacity: disabled ? 0.6 : 1,
                        }}
                    />

                    {/* 高亮轨道 */}
                    <Animated.View
                        style={[
                            {
                                position: 'absolute',
                                top: 30,
                                left: dotSize / 2,
                                height: trackHeight,
                                borderRadius: trackHeight / 2,
                            },
                            highlightStyle,
                        ]}
                    />

                    {/* 步骤点 */}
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
                                    borderColor: colors.inactive,
                                    backgroundColor: colors.thumbBg,
                                    zIndex: 2,
                                    opacity: disabled ? 0.6 : 1,
                                }}
                            />
                        ))}

                        {/* 滑块 */}
                        <Animated.View style={thumbStyle} />
                    </View>
                </Animated.View>
            </PanGestureHandler>

            {/* 步骤标签 */}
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
                        style={[
                            {
                                position: 'absolute',
                                left: idx * stepSpacing + dotSize / 2 - 16,
                                width: 35,
                                textAlign: 'center',
                                color: idx === currentStep ? colors.active : colors.inactive,
                                opacity: disabled ? 0.6 : 1,
                            },
                            textStyle,
                        ]}
                    >
                        {typeof step === 'string' ? step : step.label}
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
        alignItems: 'center',
    },
    stepsContainer: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        left: 0,
        top: 0,
    },
})

export default StepSelector
