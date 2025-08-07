import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { View, Text, StyleSheet, Vibration } from 'react-native'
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

const StepSelector = React.memo(
    ({
        steps = [1, 25, 50, 75, 100],
        value,
        defaultValue = 1,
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
    }) => {
        const theme = useSelector((state) => state.user.theme)
        const [trackWidth, setTrackWidth] = useState(0)
        const isInitializing = useSharedValue(true)

        // 用于标识是否是用户交互触发的变化
        const isUserInteracting = useSharedValue(false)
        // 添加一个标识来防止循环更新
        const isInternalUpdating = useSharedValue(false)

        const lastValueShared = useSharedValue(null)

        // Shared values
        const translateX = useSharedValue(0)
        const lastVibratedValue = useSharedValue(null)
        const tooltipOpacity = useSharedValue(0)

        const minStepValue = Math.min(...steps)
        const maxStepValue = Math.max(...steps)

        const [tooltipLabel, setTooltipLabel] = useState(steps[0] || 0)

        const stepSpacing = trackWidth > 0 ? (trackWidth - dotSize) / (steps.length - 1) : 0

        // 修复样式颜色
        const colors = {
            active: activeColor || jsTheme[theme].colorText,
            inactive: inactiveColor || jsTheme[theme].colorTextSubtleWeak,
            thumbBg: jsTheme[theme].bgColor,
        }

        const stepValues = steps

        // 将检查结果存储在SharedValue中
        const isConsecutiveStepsShared = useSharedValue(false)

        // 检查是否是等差数列（步长为1）
        const isConsecutiveSteps = useMemo(() => {
            if (steps.length < 2) return false
            const step = steps[1] - steps[0]
            if (step !== 1) return false
            for (let i = 2; i < steps.length; i++) {
                if (steps[i] - steps[i - 1] !== 1) return false
            }
            return true
        }, [steps])

        // 更新SharedValue
        useEffect(() => {
            isConsecutiveStepsShared.value = isConsecutiveSteps
        }, [isConsecutiveSteps, isConsecutiveStepsShared])

        // 只在用户交互时触发回调
        const handleValueChange = useCallback(
            (leverageValue, isUserTriggered = false) => {
                const clampedValue = Math.max(minStepValue, Math.min(maxStepValue, leverageValue))

                if (lastValueShared.value !== clampedValue) {
                    lastValueShared.value = clampedValue
                    setTooltipLabel(clampedValue)

                    // 只有用户交互时才触发回调
                    if (isUserTriggered) {
                        onValueChange?.(clampedValue)
                    }
                }
            },
            [onValueChange, minStepValue, maxStepValue, lastValueShared],
        )

        const triggerVibration = useCallback(() => {
            Vibration.vibrate(10)
        }, [])

        // 修复：只在用户交互且非内部更新时触发回调
        useDerivedValue(() => {
            if (!trackWidth || disabled || isInitializing.value || isInternalUpdating.value) return

            const percent = (translateX.value - dotSize / 2) / (trackWidth - dotSize)
            const clampedPercent = Math.min(1, Math.max(0, percent))

            const rangeValue = minStepValue + (maxStepValue - minStepValue) * clampedPercent
            const clampedValue = Math.max(
                minStepValue,
                Math.min(maxStepValue, Math.round(rangeValue)),
            )

            // 只有在用户交互时才触发回调
            if (clampedValue !== lastValueShared.value) {
                runOnJS(handleValueChange)(clampedValue, isUserInteracting.value)
            }
        })

        const activeIndex = useDerivedValue(() => {
            const currentX = translateX.value
            const exactIndex = steps.findIndex((_, idx) => {
                const expectedX = dotSize / 2 + idx * stepSpacing
                return Math.abs(currentX - expectedX) < 1
            })
            return exactIndex
        })

        // 程序内部更新时不触发回调
        useEffect(() => {
            if (trackWidth > 0 && !isInitializing.value) {
                const initialValue = value !== undefined ? value : defaultValue
                const clampedValue = Math.max(minStepValue, Math.min(maxStepValue, initialValue))

                const percentage = (clampedValue - minStepValue) / (maxStepValue - minStepValue)
                const targetX = dotSize / 2 + percentage * (trackWidth - dotSize)

                if (Math.abs(translateX.value - targetX) > 1) {
                    isInternalUpdating.value = true
                    translateX.value = withTiming(targetX, { duration: 150 }, () => {
                        isInternalUpdating.value = false
                    })
                    if (lastValueShared.value !== clampedValue) {
                        lastValueShared.value = clampedValue
                        setTooltipLabel(clampedValue)
                    }
                }
            } else if (trackWidth > 0 && isInitializing.value) {
                const initialValue = value !== undefined ? value : defaultValue
                const clampedValue = Math.max(minStepValue, Math.min(maxStepValue, initialValue))

                const percentage = (clampedValue - minStepValue) / (maxStepValue - minStepValue)
                const targetX = dotSize / 2 + percentage * (trackWidth - dotSize)

                translateX.value = targetX
                lastValueShared.value = clampedValue
                setTooltipLabel(clampedValue)
                isInitializing.value = false
            }
        }, [trackWidth, value, defaultValue, minStepValue, maxStepValue, dotSize])

        // 外部更新时不触发回调
        useEffect(() => {
            if (
                trackWidth > 0 &&
                currentStepIndex !== undefined &&
                currentStepIndex >= 0 &&
                currentStepIndex < steps.length &&
                !isInitializing.value &&
                !isUserInteracting.value // 添加用户交互检查
            ) {
                const targetX = dotSize / 2 + currentStepIndex * stepSpacing
                isInternalUpdating.value = true
                translateX.value = withTiming(targetX, { duration: 200 }, () => {
                    isInternalUpdating.value = false
                })

                const step = steps[currentStepIndex]
                const stepValue =
                    typeof step === 'string' ? parseInt(step.replace('%', ''), 10) : step
                handleValueChange(stepValue, false)
            }
        }, [
            currentStepIndex,
            trackWidth,
            steps,
            dotSize,
            stepSpacing,
            handleValueChange,
            isUserInteracting,
        ])

        // 手势处理时标记为用户交互
        const gestureHandler = useAnimatedGestureHandler({
            onStart: (event, ctx) => {
                'worklet'
                if (disabled || trackWidth === 0) return

                // 标记为用户交互开始
                isUserInteracting.value = true
                isInternalUpdating.value = false // 确保内部更新标识被清除

                const rawX = Math.max(dotSize / 2, Math.min(trackWidth - dotSize / 2, event.x))

                ctx.startX = rawX
                ctx.originalStartX = rawX
                ctx.startTime = Date.now()
                ctx.isClick = true
                ctx.hasMoved = false

                tooltipOpacity.value = withTiming(1)
            },
            onActive: (event, ctx) => {
                'worklet'
                if (disabled || trackWidth === 0) return

                const moveDistance = Math.abs(event.translationX)
                if (moveDistance > 5) {
                    ctx.isClick = false
                    ctx.hasMoved = true
                }

                const newX = ctx.originalStartX + event.translationX
                const clampedX = Math.max(dotSize / 2, Math.min(trackWidth - dotSize / 2, newX))
                translateX.value = clampedX

                const percent = (translateX.value - dotSize / 2) / (trackWidth - dotSize)
                const clampedPercent = Math.min(1, Math.max(0, percent))
                const rangeValue = minStepValue + (maxStepValue - minStepValue) * clampedPercent
                const realValue = Math.max(
                    minStepValue,
                    Math.min(maxStepValue, Math.round(rangeValue)),
                )

                if (stepValues.includes(realValue) && lastVibratedValue.value !== realValue) {
                    lastVibratedValue.value = realValue
                    runOnJS(triggerVibration)()
                }

                if (!stepValues.includes(realValue)) {
                    lastVibratedValue.value = null
                }
            },
            onEnd: (event, ctx) => {
                'worklet'
                if (disabled || trackWidth === 0) return

                const currentX = translateX.value
                const closestIdx = Math.round((currentX - dotSize / 2) / stepSpacing)
                const clampedIdx = Math.max(0, Math.min(steps.length - 1, closestIdx))
                const targetX = dotSize / 2 + clampedIdx * stepSpacing

                // 标记为内部更新，防止循环
                isInternalUpdating.value = true

                // 如果是点击（没有明显移动）
                if (ctx.isClick && !ctx.hasMoved) {
                    // 直接移动到最近的节点
                    translateX.value = withTiming(targetX, { duration: 150 }, () => {
                        isUserInteracting.value = false
                        isInternalUpdating.value = false
                    })

                    if (onStepChange) {
                        const stepValue = steps[clampedIdx]
                        const clampedValue = Math.max(
                            minStepValue,
                            Math.min(maxStepValue, stepValue),
                        )
                        runOnJS(onStepChange)(clampedValue)
                    }
                } else {
                    // 如果是拖拽结束
                    if (isConsecutiveStepsShared.value) {
                        // 等差数列：强制吸附到最近节点
                        translateX.value = withTiming(targetX, { duration: 100 }, () => {
                            isUserInteracting.value = false
                            isInternalUpdating.value = false
                        })
                    } else {
                        // 非等差数列：保持当前位置
                        isUserInteracting.value = false
                        isInternalUpdating.value = false
                    }
                }

                tooltipOpacity.value = withTiming(0)
            },
            onFail: (event, ctx) => {
                'worklet'
                if (disabled || trackWidth === 0) return

                const closestIdx = Math.round((event.x - dotSize / 2) / stepSpacing)
                const targetX = dotSize / 2 + closestIdx * stepSpacing

                isInternalUpdating.value = true
                translateX.value = withTiming(targetX, { duration: 100 }, () => {
                    isUserInteracting.value = false
                    isInternalUpdating.value = false
                })

                if (onStepChange) {
                    const stepValue = steps[closestIdx]
                    const clampedValue = Math.max(minStepValue, Math.min(maxStepValue, stepValue))
                    runOnJS(onStepChange)(clampedValue)
                }
                tooltipOpacity.value = withTiming(0)
            },
        })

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

        const tooltipStyle = useAnimatedStyle(() => ({
            position: 'absolute',
            left: translateX.value - thumbSize,
            top: 20 - thumbSize - 8,
            opacity: tooltipOpacity.value,
            zIndex: 100,
        }))

        return (
            <View
                style={[styles.container, style]}
                onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
                accessibilityLabel={accessibilityLabel}
            >
                <PanGestureHandler
                    onGestureEvent={gestureHandler}
                    shouldCancelWhenOutside={false}
                    enabled={!disabled}
                >
                    <Animated.View style={{ width: '100%', height: 60 }}>
                        {/* Track background */}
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

                        {/* Active track */}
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

                        {/* Step dots */}
                        <View style={styles.stepsContainer}>
                            {steps.map((_, idx) => (
                                <View
                                    key={`dot-${idx}`}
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

                            {/* Thumb */}
                            <Animated.View style={thumbStyle} />
                        </View>

                        {/* Tooltip */}
                        <Animated.View style={tooltipStyle}>
                            <Text
                                style={{
                                    backgroundColor: '#333',
                                    color: 'white',
                                    paddingHorizontal: 6,
                                    paddingVertical: 2,
                                    fontSize: 12,
                                    borderRadius: 4,
                                    textAlign: 'center',
                                }}
                            >
                                {tooltipLabel}
                            </Text>
                        </Animated.View>
                    </Animated.View>
                </PanGestureHandler>

                {/* Labels */}
                <View
                    style={{
                        width: trackWidth,
                        top: 30 + dotSize / 2 + 8,
                    }}
                    className="absolute left-0 flex-row justify-start"
                >
                    {steps.map((step, idx) => (
                        <Animated.Text
                            key={`label-${idx}`}
                            style={[
                                {
                                    position: 'absolute',
                                    left: idx * stepSpacing + dotSize / 2 - 16,
                                    width: 35,
                                    textAlign: 'center',
                                    opacity: disabled ? 0.6 : 1,
                                },
                                textStyle,
                                useAnimatedStyle(() => ({
                                    color:
                                        activeIndex.value === idx ? colors.active : colors.inactive,
                                })),
                            ]}
                        >
                            {step}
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
    stepsContainer: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        left: 0,
        top: 0,
    },
})

export default StepSelector
