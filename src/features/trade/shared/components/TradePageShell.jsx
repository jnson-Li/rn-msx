import React, { useCallback, useRef, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated'

const HIDE_THRESHOLD = 10
const SHOW_THRESHOLD = 5
const ANIMATION_DURATION = 220
const ANIMATION_LOCK_DURATION = ANIMATION_DURATION + 80

export default function TradePageShell({
    modeTabs,
    symbolHeader,
    stickyHeader,
    content,
    bottomArea,
}) {
    const [tabBarHeight, setTabBarHeight] = useState(0)
    const translateY = useSharedValue(0)
    const isHiddenRef = useRef(false)
    const isAnimatingRef = useRef(false)
    const animationTimeoutRef = useRef(null)
    // 锁定期间也要记录最新的滚动位置，等锁释放后用它重新评估状态——
    // 否则用户在锁期间快速滚回顶部并停下，再没有新的滚动事件触发显示。
    const lastScrollYRef = useRef(0)

    // 按当前 y 与状态决定要不要触发显隐切换。同时被 handleScroll 与锁释放时调用。
    const evaluateAndTrigger = useCallback(() => {
        const y = lastScrollYRef.current
        if (!isHiddenRef.current && y > HIDE_THRESHOLD) {
            isHiddenRef.current = true
            animateToRef.current?.(true)
        } else if (isHiddenRef.current && y < SHOW_THRESHOLD) {
            isHiddenRef.current = false
            animateToRef.current?.(false)
        }
    }, [])

    const animateToRef = useRef(null)

    const animateTo = useCallback(
        (toHidden) => {
            if (!tabBarHeight) return
            isAnimatingRef.current = true
            translateY.value = withTiming(toHidden ? -tabBarHeight : 0, {
                duration: ANIMATION_DURATION,
                easing: Easing.out(Easing.cubic),
            })
            if (animationTimeoutRef.current) {
                clearTimeout(animationTimeoutRef.current)
            }
            animationTimeoutRef.current = setTimeout(() => {
                isAnimatingRef.current = false
                animationTimeoutRef.current = null
                // 锁期间 y 可能已经越过阈值。释放锁的瞬间立刻按当前 y 再评估一次，
                // 防止「锁期间滑到顶但停手了」之类情况下 tab bar 卡在错误状态。
                evaluateAndTrigger()
            }, ANIMATION_LOCK_DURATION)
        },
        [tabBarHeight, translateY, evaluateAndTrigger],
    )

    animateToRef.current = animateTo

    const handleScroll = useCallback(
        (event) => {
            if (!tabBarHeight) return

            // 始终更新最新的 y，即便处于锁定期；锁释放后会用这个值兜底。
            lastScrollYRef.current = event.nativeEvent.contentOffset.y

            if (isAnimatingRef.current) return

            evaluateAndTrigger()
        },
        [tabBarHeight, evaluateAndTrigger],
    )

    const handleTabBarLayout = useCallback(
        (event) => {
            if (tabBarHeight !== 0) return
            const h = event.nativeEvent.layout.height
            if (h > 0) setTabBarHeight(h)
        },
        [tabBarHeight],
    )

    const shellAnimatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: translateY.value }],
    }))

    return (
        <View className="flex-1 bg-[--bg-color]" style={styles.root}>
            <Animated.View
                style={[
                    styles.shell,
                    tabBarHeight > 0 ? { bottom: -tabBarHeight } : null,
                    shellAnimatedStyle,
                ]}
            >
                <View onLayout={handleTabBarLayout}>{modeTabs}</View>
                {symbolHeader}
                {stickyHeader}

                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    onScroll={handleScroll}
                    scrollEventThrottle={1}
                >
                    <View style={styles.content}>{content}</View>

                    {bottomArea ? <View style={styles.bottomArea}>{bottomArea}</View> : null}
                </ScrollView>
            </Animated.View>
        </View>
    )
}

const styles = StyleSheet.create({
    root: {
        overflow: 'hidden',
    },
    shell: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: 24,
    },
    content: {
        flex: 1,
    },
    // bottomArea: {
    //     marginTop: 16,
    // },
})
