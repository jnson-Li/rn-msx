import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
    Animated,
    Easing,
    PanResponder,
    StyleSheet,
    View,
    type LayoutChangeEvent,
    type PanResponderGestureState,
} from 'react-native'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'
import CustomTabBar, { type CustomTabBarRoute, type CustomTabBarTheme } from './CustomTabBar'

const TAB_SWIPE_ANIMATION_DURATION = 440
const DIRECTION_LOCK_DISTANCE = proportionalScale(6)
const HORIZONTAL_CAPTURE_DISTANCE = proportionalScale(8)
const VERTICAL_SCROLL_DISTANCE = proportionalVerticalScale(12)
const HORIZONTAL_CAPTURE_RATIO = 1.08
const CLEAR_VERTICAL_INTENT_RATIO = 1.35

interface Props {
    index: number
    routes: CustomTabBarRoute[]
    onIndexChange: (index: number) => void
    renderScene: (props: { route: CustomTabBarRoute }) => React.ReactNode
    tabBarTheme?: CustomTabBarTheme
    minHeight?: number
    shouldBlockSwipe?: () => boolean
}

export default function MainStaticTabs({
    index,
    routes,
    onIndexChange,
    renderScene,
    tabBarTheme,
    minHeight = proportionalVerticalScale(400),
    shouldBlockSwipe,
}: Props) {
    const position = useRef(new Animated.Value(index)).current
    const scenesTranslateX = useRef(new Animated.Value(0)).current
    const previousIndexRef = useRef(index)
    const hasInitializedTranslateRef = useRef(false)
    const [containerWidth, setContainerWidth] = useState(0)
    const [renderedRouteKeys, setRenderedRouteKeys] = useState<string[]>(
        routes[index] ? [routes[index].key] : [],
    )
    const isHorizontalGestureRef = useRef(false)
    const gestureIntentRef = useRef<'idle' | 'horizontal' | 'vertical'>('idle')

    const activeRoute = routes[index]

    useEffect(() => {
        position.setValue(index)
    }, [index, position])

    useEffect(() => {
        const availableRouteKeys = new Set(routes.map((route) => route.key))

        setRenderedRouteKeys((prev) => {
            const nextKeys = prev.filter((key) => availableRouteKeys.has(key))

            if (activeRoute && !nextKeys.includes(activeRoute.key)) {
                nextKeys.push(activeRoute.key)
            }

            return nextKeys
        })
    }, [activeRoute, routes])

    useEffect(() => {
        if (!containerWidth) return

        const nextTranslateX = -index * containerWidth

        if (!hasInitializedTranslateRef.current) {
            scenesTranslateX.setValue(nextTranslateX)
            hasInitializedTranslateRef.current = true
            previousIndexRef.current = index
            return
        }

        if (previousIndexRef.current === index) {
            scenesTranslateX.setValue(nextTranslateX)
            return
        }

        scenesTranslateX.stopAnimation()

        Animated.timing(scenesTranslateX, {
            toValue: nextTranslateX,
            duration: TAB_SWIPE_ANIMATION_DURATION,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start()

        previousIndexRef.current = index
    }, [containerWidth, index, scenesTranslateX])

    const handleSwipeTab = useCallback(
        (dx: number, vx: number) => {
            const hasEnoughDistance = Math.abs(dx) > proportionalScale(48)
            const hasEnoughVelocity = Math.abs(vx) > 0.35

            if (!hasEnoughDistance && !hasEnoughVelocity) return

            if (dx < 0 && index < routes.length - 1) {
                onIndexChange(index + 1)
                return
            }

            if (dx > 0 && index > 0) {
                onIndexChange(index - 1)
            }
        },
        [index, onIndexChange, routes.length],
    )

    const jumpTo = useCallback(
        (key: string) => {
            const nextIndex = routes.findIndex((route) => route.key === key)
            if (nextIndex < 0 || nextIndex === index) return

            onIndexChange(nextIndex)
        },
        [index, onIndexChange, routes],
    )

    const handleContainerLayout = useCallback((event: LayoutChangeEvent) => {
        const nextWidth = Math.ceil(event.nativeEvent.layout.width)

        setContainerWidth((prev) => {
            if (prev === nextWidth) return prev
            return nextWidth
        })
    }, [])

    const shouldCaptureHorizontalSwipe = useCallback(
        (gestureState: PanResponderGestureState) => {
            if (shouldBlockSwipe?.()) {
                gestureIntentRef.current = 'idle'
                return false
            }

            const absDx = Math.abs(gestureState.dx)
            const absDy = Math.abs(gestureState.dy)

            if (gestureIntentRef.current === 'horizontal') {
                return true
            }

            if (gestureIntentRef.current === 'vertical') {
                return false
            }

            if (absDx < DIRECTION_LOCK_DISTANCE && absDy < DIRECTION_LOCK_DISTANCE) {
                return false
            }

            const hasClearVerticalIntent =
                absDy > VERTICAL_SCROLL_DISTANCE && absDy > absDx * CLEAR_VERTICAL_INTENT_RATIO

            if (hasClearVerticalIntent) {
                gestureIntentRef.current = 'vertical'
                return false
            }

            const hasClearHorizontalIntent =
                absDx > HORIZONTAL_CAPTURE_DISTANCE && absDx > absDy * HORIZONTAL_CAPTURE_RATIO

            if (hasClearHorizontalIntent) {
                gestureIntentRef.current = 'horizontal'
                return true
            }

            return false
        },
        [shouldBlockSwipe],
    )

    const panResponder = useMemo(
        () =>
            PanResponder.create({
                onStartShouldSetPanResponderCapture: () => {
                    gestureIntentRef.current = 'idle'
                    isHorizontalGestureRef.current = false
                    return false
                },
                onStartShouldSetPanResponder: () => false,
                onMoveShouldSetPanResponderCapture: (_, gestureState) => {
                    const shouldCapture = shouldCaptureHorizontalSwipe(gestureState)

                    if (shouldCapture) {
                        isHorizontalGestureRef.current = true
                    }

                    // Let nested horizontal scroll views (like MarketCategoryTabs) win first.
                    return false
                },
                onMoveShouldSetPanResponder: (_, gestureState) => {
                    const shouldCapture = shouldCaptureHorizontalSwipe(gestureState)

                    if (shouldCapture) {
                        isHorizontalGestureRef.current = true
                    }

                    return shouldCapture
                },
                onPanResponderGrant: () => {
                    gestureIntentRef.current = 'horizontal'
                    isHorizontalGestureRef.current = true
                },
                onPanResponderRelease: (_, gestureState) => {
                    if (isHorizontalGestureRef.current) {
                        handleSwipeTab(gestureState.dx, gestureState.vx)
                    }

                    isHorizontalGestureRef.current = false
                    gestureIntentRef.current = 'idle'
                },
                onPanResponderTerminate: (_, gestureState) => {
                    if (isHorizontalGestureRef.current) {
                        handleSwipeTab(gestureState.dx, gestureState.vx)
                    }

                    isHorizontalGestureRef.current = false
                    gestureIntentRef.current = 'idle'
                },
                onPanResponderTerminationRequest: () => true,
                onShouldBlockNativeResponder: () => true,
            }),
        [handleSwipeTab, shouldCaptureHorizontalSwipe],
    )

    if (!activeRoute) return null

    const renderedRoutes = routes.filter((route) => renderedRouteKeys.includes(route.key))

    return (
        <View>
            <CustomTabBar
                navigationState={{ index, routes }}
                jumpTo={jumpTo}
                position={position}
                layout={{ width: 0, height: 0 }}
                theme={tabBarTheme}
            />

            <View
                onLayout={handleContainerLayout}
                style={{ height: minHeight, overflow: 'hidden' }}
                {...panResponder.panHandlers}
            >
                {containerWidth > 0 ? (
                    <Animated.View
                        style={[
                            styles.scenesTrack,
                            { transform: [{ translateX: scenesTranslateX }] },
                        ]}
                    >
                        {renderedRoutes.map((route) => {
                            const routeIndex = routes.findIndex(
                                (candidateRoute) => candidateRoute.key === route.key,
                            )

                            return (
                                <View
                                    key={route.key}
                                    style={[
                                        styles.scene,
                                        {
                                            width: containerWidth,
                                            left: routeIndex * containerWidth,
                                        },
                                    ]}
                                >
                                    {renderScene({ route })}
                                </View>
                            )
                        })}
                    </Animated.View>
                ) : (
                    <View>{renderScene({ route: activeRoute })}</View>
                )}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    scenesTrack: {
        flex: 1,
    },
    scene: {
        position: 'absolute',
        top: 0,
        bottom: 0,
    },
})
