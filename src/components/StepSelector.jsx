import React, { useState, useEffect } from 'react'
import { View, Text, StyleSheet } from 'react-native'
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

const StepSelector = ({
    steps = ['1%', '25%', '50%', '75%', '100%'],
    onStepChange,
    onValueChange,
    value,
    defaultValue = '10',
}) => {
    const theme = useSelector((state) => state.user.theme)
    const [trackWidth, setTrackWidth] = useState(0)
    const dotSize = 13
    const trackHeight = 2
    const stepSpacing = trackWidth > 0 ? (trackWidth - dotSize) / (steps.length - 1) : 0
    const translateX = useSharedValue(dotSize / 2)
    const [currentStep, setCurrentStep] = useState(0)
    const [showTooltip, setShowTooltip] = useState(false)
    const [tooltipValue, setTooltipValue] = useState('1')

    // 根据外部传入的value或defaultValue初始化
    useEffect(() => {
        if (trackWidth > 0) {
            const initialValue = value || defaultValue
            const initialIndex = steps.indexOf(initialValue)
            if (initialIndex >= 0) {
                const targetX = dotSize / 2 + initialIndex * stepSpacing
                translateX.value = targetX
                setCurrentStep(initialIndex)
                setTooltipValue(initialValue)
            }
        }
    }, [trackWidth, value, defaultValue])

    // 实时计算百分比
    useDerivedValue(() => {
        if (trackWidth > dotSize) {
            const percent = (translateX.value - dotSize / 2) / (trackWidth - dotSize)
            const clampedPercent = Math.min(1, Math.max(0, percent))
            const leverageValue = Math.round(clampedPercent * 100)

            runOnJS(setTooltipValue)(`${Math.max(1, leverageValue)}`)

            if (onValueChange) {
                runOnJS(onValueChange)(Math.max(1, leverageValue))
            }
        }
    }, [translateX, trackWidth])

    // 处理点击事件
    const tapGesture = Gesture.Tap().onBegin((event) => {
        if (trackWidth <= 0) return

        // 计算点击位置对应的节点索引
        const percent = Math.min(1, Math.max(0, event.x / trackWidth))
        const closestIdx = Math.round(percent * (steps.length - 1))
        const targetX = dotSize / 2 + closestIdx * stepSpacing
        const leverageValue = steps[closestIdx]

        translateX.value = withTiming(targetX, { duration: 200 })

        runOnJS(setCurrentStep)(closestIdx)
        runOnJS(setTooltipValue)(leverageValue)
        if (onStepChange) runOnJS(onStepChange)(parseInt(leverageValue))
    })

    // 处理拖动手势
    const panGesture = Gesture.Pan()
        .onBegin(() => {
            runOnJS(setShowTooltip)(true)
        })
        .onChange((event) => {
            const newX = Math.max(
                dotSize / 2,
                Math.min(trackWidth - dotSize / 2, translateX.value + event.changeX),
            )
            translateX.value = newX
        })
        .onFinalize(() => {
            runOnJS(setShowTooltip)(false)

            const currentX = translateX.value
            const percent = (currentX - dotSize / 2) / (trackWidth - dotSize)
            const leverageValue = Math.max(1, Math.round(percent * 100))

            runOnJS(setTooltipValue)(`${leverageValue}`)
            if (onValueChange) runOnJS(onValueChange)(leverageValue)
        })

    // 组合手势
    const gesture = Gesture.Race(panGesture, tapGesture)

    const thumbStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        left: translateX.value - dotSize / 2,
        top: 30 - dotSize / 2 + trackHeight / 2,
        borderColor: jsTheme[theme].colorText,
    }))

    const highlightStyle = useAnimatedStyle(() => ({
        width: translateX.value,
    }))

    const tooltipStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        left: translateX.value - 15,
        bottom: 40,
        opacity: showTooltip ? 1 : 0,
    }))

    return (
        <View style={styles.container} onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}>
            <GestureDetector gesture={gesture}>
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
                                    borderColor:
                                        idx === currentStep
                                            ? jsTheme[theme].colorText
                                            : jsTheme[theme].colorTextSubtleWeak,
                                    backgroundColor: jsTheme[theme].bgColor,
                                    zIndex: 2,
                                }}
                            />
                        ))}
                        {/* 滑块 */}
                        <Animated.View
                            className="bg-[--bg-color]"
                            style={[styles.thumb, thumbStyle]}
                        >
                            <View style={styles.thumbInner} />
                        </Animated.View>
                    </View>
                    <Animated.View style={[styles.tooltip, tooltipStyle]}>
                        <Text style={styles.tooltipText}>{tooltipValue}</Text>
                    </Animated.View>
                </Animated.View>
            </GestureDetector>
            <View
                style={{
                    width: trackWidth,
                    top: 38,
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
                            fontSize: 12, // 添加字体大小
                        }}
                        className={
                            idx === currentStep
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
        // height: 85,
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
        // backgroundColor: '#fff',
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
    tooltip: {
        backgroundColor: '#333',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
        justifyContent: 'center',
        alignItems: 'center',
    },
    tooltipText: {
        color: 'white',
        fontSize: 12,
    },
})

export default StepSelector
