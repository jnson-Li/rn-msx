import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { View, Text, TextInput, StyleSheet, Vibration, Platform } from 'react-native'
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    useAnimatedProps,
    withTiming,
    useDerivedValue,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import * as Haptics from 'expo-haptics'
const AnimatedTextInput = Animated.createAnimatedComponent(TextInput)
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'
import { useAppFontStyle } from './AppText'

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
        emitOnDrag = false,
    }) => {
        const theme = useSelector((state) => state.user.theme)
        const [trackWidth, setTrackWidth] = useState(0)
        const [displayValue, setDisplayValue] = useState(value ?? defaultValue ?? steps?.[0] ?? 0)
        const stepStyle = useAppFontStyle({
            fontFamily: 'regular',
            useFontForAllLanguages: true,
        })
        // 简化状态管理 - 只保留必要的标志
        const isUserInteracting = useSharedValue(false)
        const panWasActive = useSharedValue(false)
        const translateX = useSharedValue(0)
        const lastVibratedValue = useSharedValue(null)
        const tooltipOpacity = useSharedValue(0)
        const lastReportedValue = useSharedValue(value || defaultValue)

        const minStepValue = Math.min(...steps)
        const maxStepValue = Math.max(...steps)
        const currentValue = useSharedValue(value || defaultValue)
        const stepSpacing = trackWidth > 0 ? (trackWidth - dotSize) / (steps.length - 1) : 0

        // 修复样式颜色
        const colors = {
            active: activeColor || jsTheme[theme].colorText,
            inactive: inactiveColor || jsTheme[theme].colorTextSubtleWeak,
            thumbBg: jsTheme[theme].colorBackgroundWindow,
        }

        // 检查是否是等差数列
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
            // 选择 Selection 反馈（轻）
            Haptics.selectionAsync()
        }, [])

        // 统一的值更新函数
        const updateValue = useCallback(
            (newValue, triggerCallback = true) => {
                const clampedValue = Math.max(minStepValue, Math.min(maxStepValue, newValue))
                if (currentValue.value !== clampedValue) {
                    currentValue.value = clampedValue
                }

                if (lastReportedValue.value !== clampedValue) {
                    lastReportedValue.value = clampedValue
                    setDisplayValue(clampedValue)
                    // setCurrentValue(clampedValue)

                    if (triggerCallback) {
                        onValueChange?.(clampedValue)
                        onStepChange?.(clampedValue)
                    }
                }
            },
            [currentValue, minStepValue, maxStepValue, onValueChange, onStepChange],
        )

        const emitValueChange = useCallback(
            (nextValue) => {
                onValueChange?.(nextValue)
                onStepChange?.(nextValue)
            },
            [onValueChange, onStepChange],
        )

        // 根据值计算位置
        const getPositionFromValue = useCallback(
            (val) => {
                const percentage = (val - minStepValue) / (maxStepValue - minStepValue)
                return dotSize / 2 + percentage * (trackWidth - dotSize)
            },
            [minStepValue, maxStepValue, dotSize, trackWidth],
        )

        // 根据位置计算值
        const getValueFromPosition = useCallback(
            (position) => {
                const percent = (position - dotSize / 2) / (trackWidth - dotSize)
                const clampedPercent = Math.min(1, Math.max(0, percent))
                const rangeValue = minStepValue + (maxStepValue - minStepValue) * clampedPercent
                return Math.max(minStepValue, Math.min(maxStepValue, Math.round(rangeValue)))
            },
            [minStepValue, maxStepValue, dotSize, trackWidth],
        )

        // 初始化和外部值变化（仅响应外部程序性更新，用户交互期间不触发）
        useEffect(() => {
            if (trackWidth > 0) {
                const targetValue = value !== undefined ? value : defaultValue
                const clampedValue = Math.max(minStepValue, Math.min(maxStepValue, targetValue))
                const targetX = getPositionFromValue(clampedValue)

                if (!isUserInteracting.value) {
                    // 已经在目标位置则只更新值，不重启动画（tap 回调触发的 re-render 走这里）
                    if (Math.abs(translateX.value - targetX) > 1) {
                        translateX.value = withTiming(targetX, { duration: 150 })
                    }
                    currentValue.value = clampedValue
                    lastReportedValue.value = clampedValue
                    setDisplayValue(clampedValue)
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
                const value =
                    typeof stepValue === 'string'
                        ? parseInt(stepValue.replace('%', ''), 10)
                        : stepValue
                updateValue(value, false)
            }
        }, [currentStepIndex, trackWidth, steps, dotSize, stepSpacing, updateValue])

        // 活跃索引计算
        // const activeIndex = useDerivedValue(() => {
        //     const currentX = translateX.value
        //     return steps.findIndex((_, idx) => {
        //         const expectedX = dotSize / 2 + idx * stepSpacing
        //         return Math.abs(currentX - expectedX) < stepSpacing / 2
        //     })
        // })

        // 修复版
        const activeIndex = useDerivedValue(() => {
            const currentX = translateX.value

            // 根据当前X位置计算对应的实际值
            const percent = (currentX - dotSize / 2) / (trackWidth - dotSize)
            const clampedPercent = Math.min(1, Math.max(0, percent))
            const currentVal = minStepValue + (maxStepValue - minStepValue) * clampedPercent
            const roundedVal = Math.round(currentVal)

            // 只有当滑块正好在某个步骤点上时才激活对应的标签
            return steps.findIndex((step) => step === roundedVal)
        })

        // 点击手势
        const tapGesture = Gesture.Tap().onStart((event) => {
            'worklet'
            if (disabled || trackWidth === 0) return

            const clampedX = Math.max(dotSize / 2, Math.min(trackWidth - dotSize / 2, event.x))
            const closestIdx = Math.round((clampedX - dotSize / 2) / stepSpacing)
            const clampedIdx = Math.max(0, Math.min(steps.length - 1, closestIdx))
            const finalValue = steps[clampedIdx]

            // 与 getPositionFromValue / dots 渲染保持相同公式
            const targetX =
                dotSize / 2 +
                ((finalValue - minStepValue) / (maxStepValue - minStepValue)) *
                    (trackWidth - dotSize)

            currentValue.value = finalValue
            isUserInteracting.value = true
            translateX.value = withTiming(targetX, { duration: 150 }, (finished) => {
                'worklet'
                isUserInteracting.value = false
                // 动画结束后再通知父组件，避免父组件 setState → useEffect → 第二个 withTiming 打断动画
                // finished 为 false 表示被新的操作取消，无需回调（新操作会自己回调）
                if (finished) {
                    scheduleOnRN(updateValue, finalValue, true)
                }
            })
        })

        // 拖拽手势 — minDistance 防止点击节点时 Pan 抢先激活打断 Tap 动画
        const panGesture = Gesture.Pan()
            .minDistance(5)
            .onStart(() => {
                'worklet'
                if (disabled || trackWidth === 0) return

                isUserInteracting.value = true
                panWasActive.value = true
                tooltipOpacity.value = withTiming(1)
            })
            .onUpdate((event) => {
                'worklet'
                if (disabled || trackWidth === 0) return

                const clampedX = Math.max(dotSize / 2, Math.min(trackWidth - dotSize / 2, event.x))
                translateX.value = clampedX

                // 实时计算并更新tooltip显示的值
                const percent = (clampedX - dotSize / 2) / (trackWidth - dotSize)
                const clampedPercent = Math.min(1, Math.max(0, percent))
                const rangeValue = minStepValue + (maxStepValue - minStepValue) * clampedPercent
                const currentVal = Math.max(
                    minStepValue,
                    Math.min(maxStepValue, Math.round(rangeValue)),
                )

                // 更新tooltip显示值
                // runOnJS(setCurrentValue)(currentVal)
                currentValue.value = currentVal
                scheduleOnRN(setDisplayValue, currentVal)

                if (emitOnDrag && lastReportedValue.value !== currentVal) {
                    lastReportedValue.value = currentVal
                    scheduleOnRN(emitValueChange, currentVal)
                }

                // 震动反馈 - 只在经过预设步骤值时震动
                if (steps.includes(currentVal) && lastVibratedValue.value !== currentVal) {
                    lastVibratedValue.value = currentVal
                    scheduleOnRN(triggerVibration)
                }
            })
            .onEnd(() => {
                'worklet'
                if (disabled || trackWidth === 0) return
                const currentX = translateX.value
                let finalValue = currentValue.value

                // 只有当步长为1时才吸附到最近的步骤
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
                    translateX.value = withTiming(targetPos, {
                        duration: 100,
                    })
                } else {
                    // 不吸附，保持当前位置
                    finalValue = currentValue.value
                }

                isUserInteracting.value = false
                tooltipOpacity.value = withTiming(0)

                // 更新最终值
                scheduleOnRN(updateValue, finalValue, true)
                console.log(`Final value set: ${finalValue}`)
            })
            .onFinalize(() => {
                'worklet'
                // 只有 Pan 真正激活过才重置，防止 Tap 赢得 Race 后 Pan 取消时
                // onFinalize 覆盖 Tap 设置的 isUserInteracting，导致 useEffect 重启动画
                if (panWasActive.value) {
                    isUserInteracting.value = false
                    tooltipOpacity.value = withTiming(0)
                    panWasActive.value = false
                }
            })

        // 组合手势
        const combinedGesture = Gesture.Race(tapGesture, panGesture)

        // tooltip — 直接在 UI 线程驱动，避免 runOnJS 的延迟
        const tooltipTextProps = useAnimatedProps(() => {
            const val = currentValue.value
            return {
                text: `${val}`,
                defaultValue: `${val}`,
            }
        })

        // 样式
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
        // hooks 不可以再循环中使用
        // const animatedLabelStyles = steps.map((_, idx) =>
        //     useAnimatedStyle(() => ({
        //         color: activeIndex.value === idx ? colors.active : colors.inactive,
        //     })),
        // )

        // label激活色
        const labelAnimatedStyles = steps.map((stepValue) => ({
            color: displayValue >= stepValue ? colors.active : colors.inactive,
        }))

        const dotAnimatedStyles = steps.map((stepValue) => {
            const isActive = displayValue >= stepValue
            return {
                borderColor: isActive ? colors.active : colors.inactive,
                borderWidth: isActive ? 2 : 1,
            }
        })

        const LABEL_WIDTH = 44
        const getLabelLeft = useCallback(
            (step, idx) => {
                if (trackWidth <= 0) return 0
                if (idx === 0) return 0
                if (idx === steps.length - 1) return Math.max(0, trackWidth - LABEL_WIDTH)
                const centeredLeft = getPositionFromValue(step) - LABEL_WIDTH / 2
                return Math.max(0, Math.min(trackWidth - LABEL_WIDTH, centeredLeft))
            },
            [getPositionFromValue, trackWidth, steps.length],
        )
        return (
            <>
                <View
                    style={[styles.container, style]}
                    onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
                    accessibilityLabel={accessibilityLabel}
                >
                    <GestureDetector gesture={combinedGesture}>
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
                                {steps.map((step, idx) => (
                                    <Animated.View
                                        key={`dot-${idx}`}
                                        style={[
                                            {
                                                position: 'absolute',
                                                top: 30 - dotSize / 2 + trackHeight / 2,
                                                left: getPositionFromValue(step) - dotSize / 2,
                                                width: dotSize,
                                                height: dotSize,
                                                borderRadius: dotSize / 2,
                                                // borderWidth: 1,
                                                backgroundColor: colors.thumbBg,
                                                zIndex: 2,
                                                opacity: disabled ? 0.6 : 1,
                                                borderColor:
                                                    displayValue >= step
                                                        ? colors.active
                                                        : colors.inactive,
                                                borderWidth: displayValue >= step ? 2 : 1,
                                            },
                                            dotAnimatedStyles[idx], // 使用预先创建的样式
                                        ]}
                                    />
                                ))}

                                {/* Thumb */}
                                <Animated.View style={thumbStyle} />
                            </View>

                            {/* Tooltip */}
                            <Animated.View style={tooltipStyle}>
                                <AnimatedTextInput
                                    animatedProps={tooltipTextProps}
                                    editable={false}
                                    underlineColorAndroid="transparent"
                                    style={[
                                        {
                                            backgroundColor: '#383838', // tip 背景色
                                            color: 'white',
                                            paddingHorizontal: 6,
                                            paddingVertical: 2,
                                            fontSize: 12,
                                            borderRadius: 4,
                                            textAlign: 'center',
                                            minWidth: 30,
                                        },
                                        stepStyle,
                                    ]}
                                />
                            </Animated.View>
                        </Animated.View>
                    </GestureDetector>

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
                                        left: getLabelLeft(step, idx),
                                        width: LABEL_WIDTH,
                                        textAlign:
                                            idx === 0
                                                ? 'left'
                                                : idx === steps.length - 1
                                                  ? 'right'
                                                  : 'center',
                                        opacity: disabled ? 0.6 : 1,
                                        // color: getLabelColor(idx),
                                    },
                                    labelAnimatedStyles[idx],
                                    textStyle,
                                    stepStyle,
                                ]}
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.8}
                            >
                                {step + (customSymbol ? customSymbol : '')}
                            </Animated.Text>
                        ))}
                    </View>
                </View>
            </>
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
