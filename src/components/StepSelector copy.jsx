import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { View, Text, StyleSheet, Vibration } from 'react-native'
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    runOnJS,
    useDerivedValue,
} from 'react-native-reanimated'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'

const StepSelector = React.memo(
    ({
        steps = [1, 25, 50, 75, 100],
        value,
        defaultValue,
        onStepChange,
        onValueChange,
        disabled = false,
        currentStepIndex,
        trackHeight = 2,
        dotSize = 13,
        thumbSize = 14,
        activeColor,
        inactiveColor,
        style,
        textStyle,
        accessibilityLabel = 'Step selector',
        customSymbol,
    }) => {
        const theme = useSelector((state) => state.user.theme)
        const [trackWidth, setTrackWidth] = useState(0)

        // Shared values
        const isUserInteracting = useSharedValue(false)
        const translateX = useSharedValue(0)
        const lastVibratedValue = useSharedValue(null)
        const tooltipOpacity = useSharedValue(0)
        const currentValue = useSharedValue(value || defaultValue)
        const lastCallbackValue = useSharedValue(value || defaultValue) // 新增：记录上次回调的值

        const [tooltipValue, setTooltipValue] = useState(value || defaultValue)

        const minStepValue = useMemo(() => Math.min(...steps), [steps])
        const maxStepValue = useMemo(() => Math.max(...steps), [steps])
        const stepSpacing = useMemo(
            () => (trackWidth > 0 ? (trackWidth - dotSize) / (steps.length - 1) : 0),
            [trackWidth, dotSize, steps.length],
        )

        const colors = useMemo(
            () => ({
                active: activeColor || jsTheme[theme].colorText,
                inactive: inactiveColor || jsTheme[theme].colorTextSubtleWeak,
                thumbBg: jsTheme[theme].bgColor,
            }),
            [activeColor, inactiveColor, theme],
        )

        const isConsecutiveSteps = useMemo(() => {
            if (steps.length < 2) return false
            const step = steps[1] - steps[0]
            if (step !== 1) return false
            for (let i = 2; i < steps.length; i++) {
                if (steps[i] - steps[i - 1] !== 1) return false
            }
            return true
        }, [steps])

        const triggerVibration = useCallback(() => {
            Vibration.vibrate(10)
        }, [])

        // 优化：稳定的回调引用，避免在 worklet 中访问不稳定的闭包
        const onValueChangeRef = useRef(onValueChange)
        const onStepChangeRef = useRef(onStepChange)

        useEffect(() => {
            onValueChangeRef.current = onValueChange
            onStepChangeRef.current = onStepChange
        }, [onValueChange, onStepChange])

        // 实时更新值 - 但只在值真正改变时才触发回调
        const updateValueCallback = useCallback((newValue) => {
            onValueChangeRef.current?.(newValue)
            onStepChangeRef.current?.(newValue)
        }, [])

        const getPositionFromValue = useCallback(
            (val) => {
                const percentage = (val - minStepValue) / (maxStepValue - minStepValue)
                return dotSize / 2 + percentage * (trackWidth - dotSize)
            },
            [minStepValue, maxStepValue, dotSize, trackWidth],
        )

        // 初始化和外部值变化
        useEffect(() => {
            if (trackWidth > 0) {
                const targetValue = value !== undefined ? value : defaultValue
                const clampedValue = Math.max(minStepValue, Math.min(maxStepValue, targetValue))
                const targetX = getPositionFromValue(clampedValue)

                if (!isUserInteracting.value) {
                    translateX.value = withTiming(targetX, { duration: 150 })
                    currentValue.value = clampedValue
                    lastCallbackValue.value = clampedValue
                    setTooltipValue(clampedValue)
                }
            }
        }, [value, defaultValue, trackWidth, getPositionFromValue, minStepValue, maxStepValue])

        // currentStepIndex 变化处理
        useEffect(() => {
            if (
                trackWidth > 0 &&
                currentStepIndex !== undefined &&
                currentStepIndex >= 0 &&
                currentStepIndex < steps.length &&
                !isUserInteracting.value
            ) {
                const targetX = dotSize / 2 + currentStepIndex * stepSpacing
                translateX.value = withTiming(targetX, { duration: 200 })

                const stepValue = steps[currentStepIndex]
                const val =
                    typeof stepValue === 'string'
                        ? parseInt(stepValue.replace('%', ''), 10)
                        : stepValue
                currentValue.value = val
                lastCallbackValue.value = val
                setTooltipValue(val)
            }
        }, [currentStepIndex, trackWidth, steps, dotSize, stepSpacing])

        // 优化：活跃索引计算 - 使用缓存的常量
        const activeIndex = useDerivedValue(() => {
            const currentX = translateX.value
            const percent = (currentX - dotSize / 2) / (trackWidth - dotSize)
            const clampedPercent = Math.min(1, Math.max(0, percent))
            const currentVal = minStepValue + (maxStepValue - minStepValue) * clampedPercent
            const roundedVal = Math.round(currentVal)

            return steps.findIndex((step) => step === roundedVal)
        }, [dotSize, trackWidth, minStepValue, maxStepValue])

        // 点击手势
        const tapGesture = Gesture.Tap().onStart((event) => {
            'worklet'
            if (disabled || trackWidth === 0) return

            const clampedX = Math.max(dotSize / 2, Math.min(trackWidth - dotSize / 2, event.x))
            const closestIdx = Math.round((clampedX - dotSize / 2) / stepSpacing)
            const clampedIdx = Math.max(0, Math.min(steps.length - 1, closestIdx))
            const targetX = dotSize / 2 + clampedIdx * stepSpacing
            const finalValue = steps[clampedIdx]

            currentValue.value = finalValue
            lastCallbackValue.value = finalValue
            translateX.value = withTiming(targetX, { duration: 150 })

            runOnJS(setTooltipValue)(finalValue)
            runOnJS(updateValueCallback)(finalValue)
        })

        // 拖拽手势 - 核心优化
        const panGesture = Gesture.Pan()
            .onStart(() => {
                'worklet'
                if (disabled || trackWidth === 0) return

                isUserInteracting.value = true
                tooltipOpacity.value = withTiming(1, { duration: 100 })
            })
            .onUpdate((event) => {
                'worklet'
                if (disabled || trackWidth === 0) return

                const clampedX = Math.max(dotSize / 2, Math.min(trackWidth - dotSize / 2, event.x))

                // 直接更新位置，不使用 withTiming
                translateX.value = clampedX

                // 优化：内联计算，减少函数调用
                const percent = (clampedX - dotSize / 2) / (trackWidth - dotSize)
                const clampedPercent = Math.min(1, Math.max(0, percent))
                const rangeValue = minStepValue + (maxStepValue - minStepValue) * clampedPercent
                const newValue = Math.round(rangeValue)

                // 关键优化：只在值真正改变时才触发回调和更新
                if (newValue !== lastCallbackValue.value) {
                    currentValue.value = newValue
                    lastCallbackValue.value = newValue

                    // 实时回调
                    runOnJS(updateValueCallback)(newValue)
                    runOnJS(setTooltipValue)(newValue)

                    // 震动反馈
                    if (steps.includes(newValue) && lastVibratedValue.value !== newValue) {
                        lastVibratedValue.value = newValue
                        runOnJS(triggerVibration)()
                    }
                }
            })
            .onEnd(() => {
                'worklet'
                if (disabled || trackWidth === 0) return

                const currentX = translateX.value
                let finalValue = currentValue.value

                // 吸附逻辑
                if (isConsecutiveSteps) {
                    let closestStep = steps[0]
                    let minDistance = Math.abs(
                        dotSize / 2 +
                            ((steps[0] - minStepValue) / (maxStepValue - minStepValue)) *
                                (trackWidth - dotSize) -
                            currentX,
                    )

                    for (let i = 1; i < steps.length; i++) {
                        const stepPos =
                            dotSize / 2 +
                            ((steps[i] - minStepValue) / (maxStepValue - minStepValue)) *
                                (trackWidth - dotSize)
                        const distance = Math.abs(stepPos - currentX)
                        if (distance < minDistance) {
                            minDistance = distance
                            closestStep = steps[i]
                        }
                    }

                    finalValue = closestStep
                    const targetPos =
                        dotSize / 2 +
                        ((finalValue - minStepValue) / (maxStepValue - minStepValue)) *
                            (trackWidth - dotSize)
                    translateX.value = withTiming(targetPos, { duration: 100 })
                }

                currentValue.value = finalValue
                lastCallbackValue.value = finalValue
                isUserInteracting.value = false
                tooltipOpacity.value = withTiming(0, { duration: 150 })

                // 确保最终值被回调
                runOnJS(setTooltipValue)(finalValue)
                runOnJS(updateValueCallback)(finalValue)
            })
            .onFinalize(() => {
                'worklet'
                isUserInteracting.value = false
                tooltipOpacity.value = withTiming(0, { duration: 150 })
            })

        const combinedGesture = Gesture.Race(tapGesture, panGesture)

        // 样式优化：使用 transform 而非 left
        const thumbStyle = useAnimatedStyle(
            () => ({
                transform: [{ translateX: translateX.value - thumbSize / 2 }],
            }),
            [thumbSize],
        )

        const highlightStyle = useAnimatedStyle(() => ({
            width: translateX.value,
        }))

        const tooltipStyle = useAnimatedStyle(
            () => ({
                transform: [{ translateX: translateX.value - thumbSize }],
                opacity: tooltipOpacity.value,
            }),
            [thumbSize],
        )

        // 优化：缓存标签样式，添加依赖项
        const animatedLabelStyles = useMemo(
            () =>
                steps.map((_, idx) =>
                    // eslint-disable-next-line react-hooks/rules-of-hooks
                    useAnimatedStyle(() => ({
                        color: activeIndex.value === idx ? colors.active : colors.inactive,
                    })),
                ),
            [steps.length, colors.active, colors.inactive],
        )

        // 优化：缓存步骤点位置
        const stepDotPositions = useMemo(
            () => steps.map((step) => getPositionFromValue(step)),
            [steps, getPositionFromValue],
        )

        return (
            <View
                style={[styles.container, style]}
                onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
                accessibilityLabel={accessibilityLabel}
            >
                <GestureDetector gesture={combinedGesture}>
                    <Animated.View style={styles.gestureContainer}>
                        {/* Track background */}
                        <View
                            style={[
                                styles.trackBackground,
                                {
                                    backgroundColor: colors.inactive,
                                    top: 30,
                                    left: dotSize / 2,
                                    width: trackWidth - dotSize,
                                    height: trackHeight,
                                    borderRadius: trackHeight / 2,
                                    opacity: disabled ? 0.6 : 1,
                                },
                            ]}
                        />

                        {/* Active track */}
                        <Animated.View
                            style={[
                                styles.activeTrack,
                                {
                                    top: 30,
                                    left: dotSize / 2,
                                    height: trackHeight,
                                    borderRadius: trackHeight / 2,
                                    backgroundColor: disabled ? colors.inactive : colors.active,
                                },
                                highlightStyle,
                            ]}
                        />

                        {/* Step dots */}
                        <View style={styles.stepsContainer}>
                            {steps.map((step, idx) => (
                                <View
                                    key={`dot-${idx}`}
                                    style={[
                                        styles.stepDot,
                                        {
                                            top: 30 - dotSize / 2 + trackHeight / 2,
                                            left: stepDotPositions[idx] - dotSize / 2,
                                            width: dotSize,
                                            height: dotSize,
                                            borderRadius: dotSize / 2,
                                            borderColor: colors.inactive,
                                            backgroundColor: colors.thumbBg,
                                            opacity: disabled ? 0.6 : 1,
                                        },
                                    ]}
                                />
                            ))}

                            {/* Thumb */}
                            <Animated.View
                                style={[
                                    styles.thumb,
                                    {
                                        top: 30 - thumbSize / 2 + trackHeight / 2,
                                        width: thumbSize,
                                        height: thumbSize,
                                        borderRadius: thumbSize / 2,
                                        backgroundColor: colors.thumbBg,
                                        borderColor: disabled ? colors.inactive : colors.active,
                                    },
                                    thumbStyle,
                                ]}
                            />
                        </View>

                        {/* Tooltip */}
                        <Animated.View
                            style={[
                                styles.tooltip,
                                {
                                    top: 20 - thumbSize - 8,
                                },
                                tooltipStyle,
                            ]}
                        >
                            <Text style={styles.tooltipText}>{tooltipValue}</Text>
                        </Animated.View>
                    </Animated.View>
                </GestureDetector>

                {/* Labels */}
                <View
                    style={[
                        styles.labelsContainer,
                        {
                            width: trackWidth,
                            top: 30 + dotSize / 2 + 8,
                        },
                    ]}
                >
                    {steps.map((step, idx) => (
                        <Animated.Text
                            key={`label-${idx}`}
                            style={[
                                styles.label,
                                {
                                    left: stepDotPositions[idx] - 16,
                                    opacity: disabled ? 0.6 : 1,
                                },
                                textStyle,
                                animatedLabelStyles[idx],
                            ]}
                        >
                            {step + (customSymbol || '')}
                        </Animated.Text>
                    ))}
                </View>
            </View>
        )
    },
)

const styles = StyleSheet.create({
    container: {
        width: '100%',
        height: 60,
        justifyContent: 'center',
        alignItems: 'center',
    },
    gestureContainer: {
        width: '100%',
        height: 60,
    },
    trackBackground: {
        position: 'absolute',
    },
    activeTrack: {
        position: 'absolute',
    },
    stepsContainer: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        left: 0,
        top: 0,
    },
    stepDot: {
        position: 'absolute',
        borderWidth: 1,
        zIndex: 2,
    },
    thumb: {
        position: 'absolute',
        left: 0,
        borderWidth: 2,
        zIndex: 10,
    },
    tooltip: {
        position: 'absolute',
        left: 0,
        zIndex: 100,
    },
    tooltipText: {
        backgroundColor: '#333',
        color: 'white',
        paddingHorizontal: 6,
        paddingVertical: 2,
        fontSize: 12,
        borderRadius: 4,
        textAlign: 'center',
    },
    labelsContainer: {
        position: 'absolute',
        left: 0,
        flexDirection: 'row',
        justifyContent: 'flex-start',
    },
    label: {
        position: 'absolute',
        width: 38,
        textAlign: 'center',
    },
})

export default StepSelector
