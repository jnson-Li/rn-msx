import React, { useCallback, useImperativeHandle, useMemo, useState } from 'react'
import { LayoutChangeEvent, StyleSheet, View, ViewStyle, PixelRatio } from 'react-native'
import Animated, {
    Extrapolate,
    interpolate,
    interpolateColor,
    runOnJS,
    useAnimatedStyle,
    useDerivedValue,
    useSharedValue,
    withTiming,
    withDelay,
    withSequence,
    type SharedValue,
} from 'react-native-reanimated'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import * as Haptics from 'expo-haptics'
import AppText from './AppText'

export type StageSliderRef = {
    reset: () => void
}

type Props = {
    stages?: number
    initialStage?: number
    trackHeight?: number
    dotSize?: number
    circleRadius?: number
    lineThickness?: number
    activeColor?: string
    inactiveColor?: string
    tooltipBackground?: string
    tooltipTextColor?: string
    style?: ViewStyle
    onStageChange?: (index: number) => void
    onPercentChange?: (percent: number) => void
}

const wClamp = (v: number, min: number, max: number) => {
    'worklet'
    return Math.max(min, Math.min(max, v))
}
const clampJS = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

/** 线段：画在两个圆之间（下层），避免穿圆 & 无缝贴边 */
const Segment: React.FC<{
    startX: number
    endX: number
    centerY: number
    thickness: number
    inactiveColor: string
    activeColor: string
    progressX: SharedValue<number>
}> = ({ startX, endX, centerY, thickness, inactiveColor, activeColor, progressX }) => {
    const segWidth = Math.max(0, endX - startX)
    const activeStyle = useAnimatedStyle(() => {
        const w = wClamp(progressX.value - startX, 0, segWidth)
        return { width: w, backgroundColor: activeColor }
    }, [segWidth, activeColor])
    return (
        <>
            <View
                style={{
                    position: 'absolute',
                    left: startX,
                    top: centerY - thickness / 2,
                    width: segWidth,
                    height: thickness,
                    backgroundColor: inactiveColor,
                    borderRadius: 999,
                }}
            />
            <Animated.View
                style={[
                    {
                        position: 'absolute',
                        left: startX,
                        top: centerY - thickness / 2,
                        height: thickness,
                        borderRadius: 999,
                    },
                    activeStyle,
                ]}
            />
        </>
    )
}

/** 圆点：空心，经过时仅变边框色 */
const Dot: React.FC<{
    index: number
    x: number
    centerY: number
    r: number
    borderWidth: number
    progress: SharedValue<number>
    stages: number
    activeColor: string
    inactiveColor: string
}> = ({ index, x, centerY, r, borderWidth, progress, stages, activeColor, inactiveColor }) => {
    const dotStyle = useAnimatedStyle(() => {
        const threshold = progress.value * (stages - 1)
        const active = threshold - index >= -1e-6 ? 1 : 0
        return {
            borderColor: interpolateColor(active, [0, 1], [inactiveColor, activeColor]),
            backgroundColor: 'transparent',
        }
    }, [stages, activeColor, inactiveColor])
    return (
        <Animated.View
            style={[
                styles.dot,
                {
                    width: r * 2,
                    height: r * 2,
                    borderRadius: r,
                    borderWidth,
                    left: x - r,
                    top: centerY - r,
                },
                dotStyle,
            ]}
        />
    )
}

const triggerHaptic = () => {
    // 选择 Selection 反馈（轻）
    Haptics.selectionAsync()
    // 或者更明显一些：
    // Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
}
const StageSliderReanimated = React.forwardRef<StageSliderRef, Props>(
    (
        {
            stages = 5,
            initialStage = 0,
            dotSize = 12,
            trackHeight = 36,
            circleRadius = 6,
            lineThickness = 2,
            activeColor = '#000000',
            inactiveColor = '#D0D4DA',
            tooltipBackground = '#383838',
            tooltipTextColor = '#fff',
            style,
            onStageChange,
            onPercentChange,
        },
        ref,
    ) => {
        const [trackWidth, setTrackWidth] = useState(0)
        const [percentState, setPercentState] = useState(
            Math.round(clampJS(initialStage / Math.max(1, stages - 1), 0, 1) * 100),
        )

        const dotBorderWidth = 2

        // 共享值
        const progress = useSharedValue(clampJS(initialStage / Math.max(1, stages - 1), 0, 1)) // 0..1

        useImperativeHandle(ref, () => ({
            reset: () => {
                const target = clampJS(initialStage / Math.max(1, stages - 1), 0, 1)
                progress.value = withTiming(target, { duration: 160 })
                setPercentState(Math.round(target * 100))
            },
        }))

        const isDragging = useSharedValue(false)
        const dragStartPx = useSharedValue(0)
        const tooltipOpacity = useSharedValue(0)
        const layoutReady = trackWidth > 0
        const r = circleRadius
        const thumbRadius = dotSize / 2
        // 内边距需同时容纳刻度圆点与拇指，避免滑到两端时被父级 overflow 裁切
        const paddingH = Math.max(r, thumbRadius)
        const effectiveWidth = Math.max(0, trackWidth - paddingH * 2)
        const centerY = trackHeight / 2

        // 🔔 记录上次触发过震动的整数百分比
        const lastHapticPct = useSharedValue(
            Math.round(clampJS(initialStage / Math.max(1, stages - 1), 0, 1) * 100),
        )

        // 均匀分布：圆心 X
        const centers = useMemo(() => {
            if (!layoutReady || stages < 2) return Array(stages).fill(paddingH)
            return Array.from(
                { length: stages },
                (_, i) => paddingH + (i / (stages - 1)) * effectiveWidth,
            )
        }, [layoutReady, stages, paddingH, effectiveWidth])

        // 当前拇指圆心 X（像素）
        const progressX = useDerivedValue(() =>
            interpolate(
                progress.value,
                [0, 1],
                [paddingH, paddingH + effectiveWidth],
                Extrapolate.CLAMP,
            ),
        )

        // 实时百分比（JS 回调）
        const updatePercentJS = useCallback(
            (pct: number) => {
                setPercentState(pct)
                onPercentChange?.(pct)
            },
            [onPercentChange],
        )
        useDerivedValue(() => {
            runOnJS(updatePercentJS)(Math.round(progress.value * 100))
        }, [updatePercentJS])

        // 🔔 拖动时：每当“整数百分比”变化一次就触发一次震动
        useDerivedValue(() => {
            if (!isDragging.value) return
            const pctInt = Math.round(progress.value * 100)
            if (pctInt !== lastHapticPct.value) {
                lastHapticPct.value = pctInt
                runOnJS(triggerHaptic)() // 回到 JS 线程触发触觉
            }
        }, [])

        /** 拖拽（不吸附） */
        const pan = Gesture.Pan()
            .minDistance(3) // 轻微抖动不算拖拽，防止触发 tap
            .onBegin(() => {
                if (!layoutReady) return
                isDragging.value = true
                dragStartPx.value = progress.value * effectiveWidth
                lastHapticPct.value = Math.round(progress.value * 100)
                tooltipOpacity.value = withTiming(1, { duration: 120 }) // 只在拖拽时显示
            })
            .onUpdate((e) => {
                if (!layoutReady) return
                const nextPx = wClamp(dragStartPx.value + e.translationX, 0, effectiveWidth)
                progress.value = effectiveWidth === 0 ? 0 : nextPx / effectiveWidth
            })
            .onFinalize(() => {
                isDragging.value = false
                tooltipOpacity.value = withTiming(0, { duration: 120 }) // 拖拽结束立刻隐藏
            })

        /** 点击吸附（只点击吸附；不显示长提示） */
        const tap = Gesture.Tap().onEnd((e) => {
            if (!layoutReady) return
            // ⚠️ 不能用 JS 数组（centers）做 worklet 内遍历；改为数学公式计算最近阶段
            const x = wClamp(e.x, paddingH, paddingH + effectiveWidth)
            const step = stages - 1 > 0 ? effectiveWidth / (stages - 1) : 0
            const idx = step > 0 ? Math.round((x - paddingH) / step) : 0
            const clampedIdx = Math.max(0, Math.min(stages - 1, idx))
            const to = stages - 1 > 0 ? clampedIdx / (stages - 1) : 0

            progress.value = withTiming(to, { duration: 160 }, (finished) => {
                if (finished) {
                    // 拇指到位后再显示 tooltip：淡入 -> 等待 1s -> 淡出
                    tooltipOpacity.value = withSequence(
                        withTiming(1, { duration: 120 }),
                        withDelay(1000, withTiming(0, { duration: 200 })),
                    )

                    // 回到 JS 线程执行回调（如 onStageChange、触觉）
                    if (onStageChange) runOnJS(onStageChange)(clampedIdx)
                    runOnJS(triggerHaptic)()
                }
            })
        })

        const gesture = Gesture.Exclusive(pan, tap)

        // 无缝线段端点（使用半像素 + 边框修正）
        const segments = useMemo(() => {
            const halfPx = 0.5 / PixelRatio.get()
            const cap = Math.max(0, r - dotBorderWidth / 2) - halfPx
            const list: { startX: number; endX: number }[] = []
            for (let i = 0; i < centers.length - 1; i++) {
                list.push({ startX: centers[i] + cap, endX: centers[i + 1] - cap })
            }
            return list
        }, [centers, r])

        // 拇指（中心对齐）
        const thumbStyle = useAnimatedStyle(() => ({
            left: progressX.value - thumbRadius,
            top: centerY - thumbRadius,
            width: dotSize,
            height: dotSize,
            borderRadius: thumbRadius,
        }))

        // 提示：靠近两端时水平偏移，避免被父级 overflow / 右侧面板裁切
        const tooltipWidth = 36
        const tooltipStyle = useAnimatedStyle(() => {
            const half = tooltipWidth / 2
            const idealLeft = progressX.value - half
            const maxLeft = Math.max(0, trackWidth - tooltipWidth)
            const clampedLeft = wClamp(idealLeft, 0, maxLeft)
            return {
                opacity: tooltipOpacity.value,
                transform: [{ translateX: clampedLeft - idealLeft }],
            }
        })

        const onLayout = (e: LayoutChangeEvent) => setTrackWidth(e.nativeEvent.layout.width)

        return (
            <GestureDetector gesture={gesture}>
                <Animated.View style={[styles.container, style]} onLayout={onLayout}>
                    <View style={[styles.track, { height: trackHeight }]}>
                        {/* 线段（在圆之间） */}
                        {segments.map((seg, i) => (
                            <Segment
                                key={`seg-${i}`}
                                startX={seg.startX}
                                endX={seg.endX}
                                centerY={centerY}
                                thickness={lineThickness}
                                inactiveColor={inactiveColor}
                                activeColor={activeColor}
                                progressX={progressX}
                            />
                        ))}

                        {/* 圆点（上层） */}
                        {centers.map((cx, i) => (
                            <Dot
                                key={`dot-${i}`}
                                index={i}
                                x={cx}
                                centerY={centerY}
                                r={r}
                                borderWidth={dotBorderWidth}
                                progress={progress}
                                stages={stages}
                                activeColor={activeColor}
                                inactiveColor={inactiveColor}
                            />
                        ))}

                        {/* 拇指 + 提示 */}
                        <Animated.View
                            style={[styles.thumbBase, { borderColor: activeColor }, thumbStyle]}
                        >
                            <Animated.View
                                style={[
                                    styles.tooltip,
                                    { backgroundColor: tooltipBackground, bottom: r * 2 + 8 },
                                    tooltipStyle,
                                ]}
                            >
                                <AppText
                                    style={{ color: tooltipTextColor, fontSize: 12 }}
                                    useFontForAllLanguages
                                >
                                    {percentState}%
                                </AppText>
                            </Animated.View>
                        </Animated.View>
                    </View>
                </Animated.View>
            </GestureDetector>
        )
    },
)

const styles = StyleSheet.create({
    container: { width: '100%' },
    track: { justifyContent: 'center' },
    dot: { position: 'absolute' },
    thumbBase: {
        position: 'absolute',
        borderWidth: 2,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
    },
    thumbShadow: {
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 1 },
        elevation: 2,
    },
    tooltip: {
        position: 'absolute',
        width: 36,
        height: 24,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 6,
        alignSelf: 'center',
    },
})

export default StageSliderReanimated
