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
        steps = ['1%', '25%', '50%', '75%', '100%'],
        value,
        defaultValue = '1',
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
        const isInitializing = useRef(true)
        const lastValue = useRef(null)

        // Shared values
        const translateX = useSharedValue(0)
        const lastVibratedValue = useSharedValue(null)
        const tooltipOpacity = useSharedValue(0)
        const [tooltipLabel, setTooltipLabel] = useState(
            typeof steps[0] === 'string' ? steps[0] : steps[0]?.label || `${steps[0]?.value}%`,
        )

        // Calculate step spacing
        const stepSpacing = trackWidth > 0 ? (trackWidth - dotSize) / (steps.length - 1) : 0

        // Calculate colors
        const colors = {
            active: activeColor || jsTheme[theme].colorText,
            inactive: inactiveColor || jsTheme[theme].colorTextSubtleWeak,
            thumbBg: jsTheme[theme].bgColor,
        }

        // Calculate step values
        const stepValues = steps.map((step) =>
            typeof step === 'string' ? parseInt(step.replace('%', ''), 10) : step.value,
        )

        // Callbacks
        const handleValueChange = useCallback(
            (leverageValue) => {
                if (lastValue.current !== leverageValue) {
                    lastValue.current = leverageValue
                    onValueChange?.(leverageValue)
                    setTooltipLabel(leverageValue)
                }
            },
            [onValueChange],
        )

        const triggerVibration = useCallback(() => {
            Vibration.vibrate(10)
        }, [])

        // Derived values
        useDerivedValue(() => {
            if (!trackWidth || disabled) return

            const percent = (translateX.value - dotSize / 2) / (trackWidth - dotSize)
            const clampedPercent = Math.min(1, Math.max(0, percent))
            const leverageValue = Math.max(1, Math.round(clampedPercent * 100))

            runOnJS(handleValueChange)(leverageValue)
        })

        const activeIndex = useDerivedValue(() => {
            const currentX = translateX.value
            const exactIndex = steps.findIndex((_, idx) => {
                const expectedX = dotSize / 2 + idx * stepSpacing
                return Math.abs(currentX - expectedX) < 1
            })
            return exactIndex
        })

        // Effects
        useEffect(() => {
            if (trackWidth > 0) {
                const initialValue = value !== undefined ? value : defaultValue
                const percentage = Math.min(1, Math.max(0, initialValue / 100))
                const targetX = dotSize / 2 + percentage * (trackWidth - dotSize)

                const closestIdx = stepValues.reduce(
                    (prev, curr, i) =>
                        Math.abs(curr - initialValue) < Math.abs(stepValues[prev] - initialValue)
                            ? i
                            : prev,
                    0,
                )

                translateX.value = withTiming(targetX, { duration: 200 })
                lastValue.current = initialValue
                isInitializing.current = false
            }
        }, [trackWidth, value, defaultValue])

        // Gesture handler
        const gestureHandler = useAnimatedGestureHandler({
            onStart: (event, ctx) => {
                'worklet'
                if (disabled || trackWidth === 0) return

                const rawX = Math.max(dotSize / 2, Math.min(trackWidth - dotSize / 2, event.x))
                translateX.value = withTiming(rawX, { duration: 150 })

                ctx.startX = rawX
                ctx.startTime = Date.now()
                ctx.isClick = true
                tooltipOpacity.value = withTiming(1)
            },
            onActive: (event, ctx) => {
                'worklet'
                if (disabled || trackWidth === 0) return

                if (Math.abs(event.translationX) > 5) {
                    ctx.isClick = false
                }

                const newX = ctx.startX + event.translationX
                translateX.value = Math.max(dotSize / 2, Math.min(trackWidth - dotSize / 2, newX))

                const percent = (translateX.value - dotSize / 2) / (trackWidth - dotSize)
                const clampedPercent = Math.min(1, Math.max(0, percent))
                const realValue = Math.round(clampedPercent * 100)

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

                if (ctx.isClick && onStepChange) {
                    const targetX = dotSize / 2 + closestIdx * stepSpacing
                    translateX.value = withTiming(targetX, { duration: 150 })

                    const step = steps[closestIdx]
                    const value =
                        typeof step === 'string' ? parseInt(step.replace('%', ''), 10) : step.value
                    runOnJS(onStepChange)(value)
                }
                tooltipOpacity.value = withTiming(0)
            },
            onFail: (event, ctx) => {
                'worklet'
                if (disabled || trackWidth === 0) return

                const closestIdx = Math.round((event.x - dotSize / 2) / stepSpacing)
                const targetX = dotSize / 2 + closestIdx * stepSpacing

                translateX.value = withTiming(targetX, { duration: 150 })

                if (onStepChange) {
                    const step = steps[closestIdx]
                    const value =
                        typeof step === 'string' ? parseInt(step.replace('%', ''), 10) : step.value
                    runOnJS(onStepChange)(value)
                }
                tooltipOpacity.value = withTiming(0)
            },
        })

        // Animated styles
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
                            {typeof step === 'string' ? step : step.label}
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
