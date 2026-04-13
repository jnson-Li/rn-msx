import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { View, Text, StyleSheet, Vibration, Platform } from 'react-native'
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    runOnJS,
    useDerivedValue,
    useAnimatedReaction,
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
        const trackWidthSV = useSharedValue(0)

        const isUserInteracting = useSharedValue(false)
        const translateX = useSharedValue(0)
        const lastVibratedValue = useSharedValue(null)
        const tooltipOpacity = useSharedValue(0)

        const minStepValue = Math.min(...steps)
        const maxStepValue = Math.max(...steps)
        const currentValue = useSharedValue(value ?? defaultValue ?? minStepValue)
        const [tooltipValue, setTooltipValue] = useState(value ?? defaultValue ?? minStepValue)
        const stepSpacing = trackWidth > 0 ? (trackWidth - dotSize) / (steps.length - 1) : 0

        const lastEmittedValueRef = useRef(value ?? defaultValue ?? minStepValue)

        const colors = {
            active: activeColor || jsTheme[theme].colorText,
            inactive: inactiveColor || jsTheme[theme].colorTextSubtleWeak,
            thumbBg: jsTheme[theme].bgColor,
        }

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
            Vibration.vibrate(Platform.OS === 'ios' ? 2 : 5)
        }, [])

        const updateValue = useCallback(
            (newValue, triggerCallback = true) => {
                const clampedValue = Math.max(minStepValue, Math.min(maxStepValue, newValue))
                if (lastEmittedValueRef.current !== clampedValue) {
                    lastEmittedValueRef.current = clampedValue
                    if (triggerCallback) {
                        onValueChange?.(clampedValue)
                        onStepChange?.(clampedValue)
                    }
                }
            },
            [minStepValue, maxStepValue, onValueChange, onStepChange],
        )

        const getPositionFromValue = useCallback(
            (val) => {
                const percentage = (val - minStepValue) / (maxStepValue - minStepValue)
                return dotSize / 2 + percentage * (trackWidth - dotSize)
            },
            [minStepValue, maxStepValue, dotSize, trackWidth],
        )

        useEffect(() => {
            if (value !== undefined && value !== null) {
                const clamped = Math.max(minStepValue, Math.min(maxStepValue, value))
                lastEmittedValueRef.current = clamped
            }
        }, [value, minStepValue, maxStepValue])

        useEffect(() => {
            if (trackWidth > 0) {
                const targetValue = value !== undefined ? value : defaultValue
                const clampedValue = Math.max(
                    minStepValue,
                    Math.min(maxStepValue, targetValue ?? minStepValue),
                )
                const targetX = getPositionFromValue(clampedValue)

                if (!isUserInteracting.value) {
                    translateX.value = withTiming(targetX, { duration: 150 })
                    currentValue.value = clampedValue
                }
            }
        }, [value, defaultValue, trackWidth, getPositionFromValue, minStepValue, maxStepValue])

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
                const nextVal =
                    typeof stepValue === 'string'
                        ? parseInt(stepValue.replace('%', ''), 10)
                        : stepValue
                const clamped = Math.max(minStepValue, Math.min(maxStepValue, nextVal))
                currentValue.value = clamped
                lastEmittedValueRef.current = clamped
                updateValue(clamped, false)
            }
        }, [currentStepIndex, trackWidth, steps, dotSize, stepSpacing, updateValue])

        /** 最后一个满足 value >= steps[i] 的下标，供标签/圆点样式复用，避免每个 step 重复做数值比较 */
        const lastActiveIdx = useDerivedValue(() => {
            const v = currentValue.value
            let last = -1
            for (let i = 0; i < steps.length; i++) {
                const s = steps[i]
                const num = typeof s === 'number' ? s : parseFloat(String(s).replace('%', ''), 10)
                if (!Number.isNaN(num) && v >= num) last = i
            }
            return last
        })

        useAnimatedReaction(
            () => currentValue.value,
            (cur, prev) => {
                if (cur !== prev) {
                    runOnJS(setTooltipValue)(cur)
                }
            },
        )

        const combinedGesture = useMemo(() => {
            const tapGesture = Gesture.Tap().onStart((event) => {
                'worklet'
                const tw = trackWidthSV.value
                if (disabled || tw === 0 || steps.length < 1) return

                const sp = (tw - dotSize) / (steps.length - 1)
                const clampedX = Math.max(dotSize / 2, Math.min(tw - dotSize / 2, event.x))
                const closestIdx = Math.round((clampedX - dotSize / 2) / sp)
                const clampedIdx = Math.max(0, Math.min(steps.length - 1, closestIdx))
                const targetX = dotSize / 2 + clampedIdx * sp
                const finalValue = steps[clampedIdx]
                const num =
                    typeof finalValue === 'number'
                        ? finalValue
                        : parseInt(String(finalValue).replace('%', ''), 10)

                currentValue.value = num
                translateX.value = withTiming(targetX, { duration: 150 })
                runOnJS(updateValue)(num, true)
            })

            const panGesture = Gesture.Pan()
                .onStart(() => {
                    'worklet'
                    if (disabled || trackWidthSV.value === 0) return

                    isUserInteracting.value = true
                    tooltipOpacity.value = withTiming(1)
                })
                .onUpdate((event) => {
                    'worklet'
                    const tw = trackWidthSV.value
                    if (disabled || tw === 0) return

                    const clampedX = Math.max(dotSize / 2, Math.min(tw - dotSize / 2, event.x))
                    translateX.value = clampedX

                    const percent = (clampedX - dotSize / 2) / (tw - dotSize)
                    const clampedPercent = Math.min(1, Math.max(0, percent))
                    const rangeValue =
                        minStepValue + (maxStepValue - minStepValue) * clampedPercent
                    const currentVal = Math.max(
                        minStepValue,
                        Math.min(maxStepValue, Math.round(rangeValue)),
                    )

                    currentValue.value = currentVal

                    if (steps.includes(currentVal) && lastVibratedValue.value !== currentVal) {
                        lastVibratedValue.value = currentVal
                        runOnJS(triggerVibration)()
                    }
                })
                .onEnd(() => {
                    'worklet'
                    const tw = trackWidthSV.value
                    if (disabled || tw === 0) return

                    const currentX = translateX.value
                    let finalValue = currentValue.value

                    if (isConsecutiveSteps) {
                        let closestStep = steps[0]
                        let minDistance = Math.abs(
                            dotSize / 2 +
                                ((steps[0] - minStepValue) / (maxStepValue - minStepValue)) *
                                    (tw - dotSize) -
                                currentX,
                        )

                        for (let i = 1; i < steps.length; i++) {
                            const stepPos =
                                dotSize / 2 +
                                ((steps[i] - minStepValue) / (maxStepValue - minStepValue)) *
                                    (tw - dotSize)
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
                                (tw - dotSize)
                        translateX.value = withTiming(targetPos, { duration: 100 })
                    } else {
                        finalValue = currentValue.value
                    }

                    currentValue.value = finalValue
                    isUserInteracting.value = false
                    tooltipOpacity.value = withTiming(0)
                    runOnJS(updateValue)(finalValue, true)
                })
                .onFinalize(() => {
                    'worklet'
                    isUserInteracting.value = false
                    tooltipOpacity.value = withTiming(0)
                })

            return Gesture.Race(tapGesture, panGesture)
        }, [
            disabled,
            dotSize,
            steps,
            minStepValue,
            maxStepValue,
            isConsecutiveSteps,
            updateValue,
            triggerVibration,
        ])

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

        const labelAnimatedStyles = steps.map((_, idx) =>
            useAnimatedStyle(() => ({
                color: idx <= lastActiveIdx.value ? colors.active : colors.inactive,
            })),
        )

        const dotAnimatedStyles = steps.map((_, idx) =>
            useAnimatedStyle(() => {
                const isActive = idx <= lastActiveIdx.value
                return {
                    borderColor: isActive ? colors.active : colors.inactive,
                    borderWidth: isActive ? 2 : 1,
                }
            }),
        )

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

        const onTrackLayout = useCallback((e) => {
            const w = e.nativeEvent.layout.width
            setTrackWidth(w)
            trackWidthSV.value = w
        }, [])

        return (
            <>
                <View
                    style={[styles.container, style]}
                    onLayout={onTrackLayout}
                    accessibilityLabel={accessibilityLabel}
                >
                    <GestureDetector gesture={combinedGesture}>
                        <Animated.View style={{ width: '100%', height: 60 }}>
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
                                                backgroundColor: colors.thumbBg,
                                                zIndex: 2,
                                                opacity: disabled ? 0.6 : 1,
                                            },
                                            dotAnimatedStyles[idx],
                                        ]}
                                    />
                                ))}

                                <Animated.View style={thumbStyle} />
                            </View>

                            <Animated.View style={tooltipStyle}>
                                <Text
                                    style={[
                                        {
                                            backgroundColor: '#333',
                                            color: 'white',
                                            paddingHorizontal: 6,
                                            paddingVertical: 2,
                                            fontSize: 12,
                                            borderRadius: 4,
                                            textAlign: 'center',
                                        },
                                    ]}
                                >
                                    {tooltipValue}
                                </Text>
                            </Animated.View>
                        </Animated.View>
                    </GestureDetector>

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
                                    },
                                    labelAnimatedStyles[idx],
                                    textStyle,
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
