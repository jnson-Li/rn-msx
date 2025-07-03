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
import { useSelector, useDispatch } from 'react-redux'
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
        if (onValueChange) {
            const percent =
                trackWidth > dotSize ? (translateX.value - dotSize / 2) / (trackWidth - dotSize) : 0
            runOnJS(onValueChange)(Math.min(1, Math.max(0, percent)))
        }
    }, [translateX, trackWidth])

    // 自由滑动手势
    const gestureHandler = useAnimatedGestureHandler({
        onStart: (_, ctx) => {
            ctx.startX = translateX.value
            if (currentStep !== null) {
                runOnJS(setCurrentStep)(null)
            }
        },
        onActive: (event, ctx) => {
            translateX.value = Math.min(
                Math.max(ctx.startX + event.translationX, dotSize / 2),
                trackWidth - dotSize / 2,
            )
        },
    })

    // 点击线段吸附
    const handleTrackPress = (e) => {
        const touchX = e.nativeEvent.locationX
        const percent = Math.min(1, Math.max(0, touchX / trackWidth))
        const closestIdx = Math.round(percent * (steps.length - 1))
        const targetX = dotSize / 2 + closestIdx * stepSpacing
        translateX.value = withTiming(targetX, { duration: 200 })
        if (onStepChange) {
            onStepChange(closestIdx)
            setCurrentStep(closestIdx)
        }
    }

    const thumbStyle = useAnimatedStyle(() => ({
        left: translateX.value - dotSize / 2,
        borderColor: jsTheme[theme].colorText,
    }))
    const highlightStyle = useAnimatedStyle(() => ({
        width: translateX.value,
    }))

    return (
        <View style={styles.container} onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}>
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
            {/* 可点击的轨道背景 */}
            <Pressable
                onPress={handleTrackPress}
                style={styles.trackPressable}
                hitSlop={{ top: 15, bottom: 15 }} // 扩大点击区域
            >
                <View style={styles.track} />
            </Pressable>

            {/* 分段点 */}
            <View style={styles.stepsContainer}>
                {steps.map((_, idx) => (
                    <Pressable
                        key={idx}
                        onPress={() => {
                            setCurrentStep(idx)
                            translateX.value = dotSize / 2 + idx * stepSpacing
                            if (onStepChange) onStepChange(idx)
                        }}
                        style={[
                            styles.step,
                            {
                                left: idx * stepSpacing,
                                borderColor: jsTheme[theme].colorTextSubtleWeak,
                                backgroundColor: jsTheme[theme].bgColor,
                            },
                        ]}
                    ></Pressable>
                ))}
                {/* 可拖动的滑块 */}
                <PanGestureHandler onGestureEvent={gestureHandler}>
                    <Animated.View style={[styles.thumb, thumbStyle]}>
                        <View style={styles.thumbInner} />
                    </Animated.View>
                </PanGestureHandler>
            </View>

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
                        className={`absolute ${idx == currentStep ? 'text-[--color-text]' : 'text-[--color-text-subtle]'} text-[12px] font-[400] text-center`}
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
    trackPressable: {
        position: 'absolute',
        top: '50%',
        left: 4,
        width: '100%',
        marginTop: -1, // 居中
    },
    track: {
        // height: 2,
        // backgroundColor: '#333',
    },
    stepsContainer: {
        // position: 'absolute',
        display: 'flex',
        alignItems: 'center',
        width: '100%',
        // top: '50%',
        // marginTop: 5, // 居中
    },
    step: {
        position: 'absolute',
        marginTop: 2,
        width: 11,
        height: 11,
        borderRadius: 6,
        borderWidth: 1,
    },
    thumb: {
        width: 14,
        height: 14,
        borderRadius: 10,
        backgroundColor: '#fff',
        borderWidth: 2,
        zIndex: 10,
        alignSelf: 'start',
    },
})

export default StepSelector
