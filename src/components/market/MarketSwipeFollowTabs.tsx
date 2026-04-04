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
const SWIPE_DISTANCE_THRESHOLD = proportionalScale(48)
const SWIPE_VELOCITY_THRESHOLD = 0.3
const SETTLE_EASING = Easing.out(Easing.cubic)

interface Props {
    index: number
    routes: CustomTabBarRoute[]
    onIndexChange: (index: number) => void
    renderScene: (props: { route: CustomTabBarRoute }) => React.ReactNode
    tabBarTheme?: CustomTabBarTheme
    minHeight?: number
    fillHeight?: boolean
    shouldBlockSwipe?: () => boolean
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export default function MarketSwipeFollowTabs({
    index,
    routes,
    onIndexChange,
    renderScene,
    tabBarTheme,
    minHeight = proportionalVerticalScale(400),
    fillHeight = false,
    shouldBlockSwipe,
}: Props) {
    const position = useRef(new Animated.Value(index)).current
    const scenesTranslateX = useRef(new Animated.Value(0)).current
    const translateXListenerRef = useRef<string | null>(null)
    const currentTranslateXRef = useRef(0)
    const dragStartTranslateXRef = useRef(0)
    const pendingIndexRef = useRef<number | null>(null)
    const hasInitializedTranslateRef = useRef(false)
    const [containerWidth, setContainerWidth] = useState(0)
    const [renderedRouteKeys, setRenderedRouteKeys] = useState<string[]>(
        routes[index] ? [routes[index].key] : [],
    )
    const isHorizontalGestureRef = useRef(false)
    const gestureIntentRef = useRef<'idle' | 'horizontal' | 'vertical'>('idle')

    const activeRoute = routes[index]

    const ensureRouteRendered = useCallback(
        (routeIndex: number) => {
            const route = routes[routeIndex]
            if (!route) return

            setRenderedRouteKeys((prev) => {
                if (prev.includes(route.key)) return prev
                return [...prev, route.key]
            })
        },
        [routes],
    )

    const animateToIndex = useCallback(
        (nextIndex: number, animated = true) => {
            if (!containerWidth) return

            const nextTranslateX = -nextIndex * containerWidth

            scenesTranslateX.stopAnimation()

            if (!animated) {
                scenesTranslateX.setValue(nextTranslateX)
                currentTranslateXRef.current = nextTranslateX
                position.setValue(nextIndex)
                return
            }

            Animated.timing(scenesTranslateX, {
                toValue: nextTranslateX,
                duration: TAB_SWIPE_ANIMATION_DURATION,
                easing: SETTLE_EASING,
                useNativeDriver: true,
            }).start()
        },
        [containerWidth, position, scenesTranslateX],
    )

    useEffect(() => {
        position.setValue(index)
    }, [index, position])

    useEffect(() => {
        translateXListenerRef.current = scenesTranslateX.addListener(({ value }) => {
            currentTranslateXRef.current = value

            if (!containerWidth) return

            const nextPosition = clamp(-value / containerWidth, 0, Math.max(routes.length - 1, 0))
            position.setValue(nextPosition)
        })

        return () => {
            if (translateXListenerRef.current) {
                scenesTranslateX.removeListener(translateXListenerRef.current)
                translateXListenerRef.current = null
            }
        }
    }, [containerWidth, position, routes.length, scenesTranslateX])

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

        ensureRouteRendered(index)

        if (!hasInitializedTranslateRef.current) {
            animateToIndex(index, false)
            hasInitializedTranslateRef.current = true
            return
        }

        if (pendingIndexRef.current === index) {
            pendingIndexRef.current = null
            return
        }

        animateToIndex(index, true)
    }, [animateToIndex, containerWidth, ensureRouteRendered, index])

    const jumpTo = useCallback(
        (key: string) => {
            const nextIndex = routes.findIndex((route) => route.key === key)
            if (nextIndex < 0 || nextIndex === index) return

            ensureRouteRendered(nextIndex)
            pendingIndexRef.current = nextIndex
            animateToIndex(nextIndex)
            onIndexChange(nextIndex)
        },
        [animateToIndex, ensureRouteRendered, index, onIndexChange, routes],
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

    const settleToIndex = useCallback(
        (gestureState: PanResponderGestureState) => {
            if (!containerWidth) return

            const { dx, vx } = gestureState
            const hasEnoughDistance = Math.abs(dx) > SWIPE_DISTANCE_THRESHOLD
            const hasEnoughVelocity = Math.abs(vx) > SWIPE_VELOCITY_THRESHOLD

            let nextIndex = index

            if ((hasEnoughDistance || hasEnoughVelocity) && dx < 0 && index < routes.length - 1) {
                nextIndex = index + 1
            } else if ((hasEnoughDistance || hasEnoughVelocity) && dx > 0 && index > 0) {
                nextIndex = index - 1
            }

            ensureRouteRendered(nextIndex)
            pendingIndexRef.current = nextIndex
            animateToIndex(nextIndex)

            if (nextIndex !== index) {
                onIndexChange(nextIndex)
            }
        },
        [animateToIndex, containerWidth, ensureRouteRendered, index, onIndexChange, routes.length],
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
                    scenesTranslateX.stopAnimation()
                    dragStartTranslateXRef.current = currentTranslateXRef.current
                },
                onPanResponderMove: (_, gestureState) => {
                    if (!isHorizontalGestureRef.current || !containerWidth) return

                    const minTranslateX = -(routes.length - 1) * containerWidth
                    const nextTranslateX = clamp(
                        dragStartTranslateXRef.current + gestureState.dx,
                        minTranslateX,
                        0,
                    )

                    scenesTranslateX.setValue(nextTranslateX)
                },
                onPanResponderRelease: (_, gestureState) => {
                    if (isHorizontalGestureRef.current) {
                        settleToIndex(gestureState)
                    }

                    isHorizontalGestureRef.current = false
                    gestureIntentRef.current = 'idle'
                },
                onPanResponderTerminate: (_, gestureState) => {
                    if (isHorizontalGestureRef.current) {
                        settleToIndex(gestureState)
                    }

                    isHorizontalGestureRef.current = false
                    gestureIntentRef.current = 'idle'
                },
                onPanResponderTerminationRequest: () => true,
                onShouldBlockNativeResponder: () => true,
            }),
        [
            containerWidth,
            routes.length,
            scenesTranslateX,
            settleToIndex,
            shouldCaptureHorizontalSwipe,
        ],
    )

    if (!activeRoute) return null

    const renderedRoutes = routes.filter((route) => renderedRouteKeys.includes(route.key))

    return (
        <View style={fillHeight ? styles.fill : undefined}>
            <CustomTabBar
                navigationState={{ index, routes }}
                jumpTo={jumpTo}
                position={position}
                layout={{ width: containerWidth, height: 0 }}
                theme={tabBarTheme}
            />

            <View
                onLayout={handleContainerLayout}
                style={[styles.scenesViewport, fillHeight ? styles.fill : undefined, { minHeight }]}
                {...panResponder.panHandlers}
            >
                {containerWidth > 0 ? (
                    <Animated.View
                        style={[
                            styles.scenesTrack,
                            {
                                width: containerWidth * routes.length,
                                transform: [{ translateX: scenesTranslateX }],
                            },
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
    fill: {
        flex: 1,
    },
    scenesViewport: {
        overflow: 'hidden',
    },
    scenesTrack: {
        flex: 1,
    },
    scene: {
        position: 'absolute',
        top: 0,
        bottom: 0,
    },
})
