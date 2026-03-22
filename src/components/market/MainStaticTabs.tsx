import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Easing, PanResponder, View, type LayoutChangeEvent } from 'react-native'
import CustomTabBar, { type CustomTabBarRoute, type CustomTabBarTheme } from './CustomTabBar'

interface Props {
    index: number
    routes: CustomTabBarRoute[]
    onIndexChange: (index: number) => void
    renderScene: (props: { route: CustomTabBarRoute }) => React.ReactNode
    tabBarTheme?: CustomTabBarTheme
    minHeight?: number
}

export default function MainStaticTabs({
    index,
    routes,
    onIndexChange,
    renderScene,
    tabBarTheme,
    minHeight = 400,
}: Props) {
    const position = useRef(new Animated.Value(index)).current
    const transitionTranslateX = useRef(new Animated.Value(0)).current
    const previousIndexRef = useRef(index)
    const animationIdRef = useRef(0)
    const [sceneHeights, setSceneHeights] = useState<Record<string, number>>({})
    const [containerWidth, setContainerWidth] = useState(0)
    const [transitionRoute, setTransitionRoute] = useState<CustomTabBarRoute | null>(null)
    const [transitionDirection, setTransitionDirection] = useState<1 | -1>(1)

    const activeRoute = routes[index]

    const currentHeight = useMemo(() => {
        if (!activeRoute) return minHeight

        const previousHeight = transitionRoute ? sceneHeights[transitionRoute.key] ?? 0 : 0

        return Math.max(sceneHeights[activeRoute.key] ?? 0, previousHeight, minHeight)
    }, [activeRoute, minHeight, sceneHeights, transitionRoute])

    useEffect(() => {
        position.setValue(index)
    }, [index, position])

    useEffect(() => {
        const previousIndex = previousIndexRef.current
        const previousRoute = routes[previousIndex]

        if (!activeRoute || !previousRoute || previousIndex === index || !containerWidth) {
            previousIndexRef.current = index
            return
        }

        const nextDirection: 1 | -1 = index > previousIndex ? 1 : -1
        const animationId = animationIdRef.current + 1

        animationIdRef.current = animationId
        setTransitionRoute(previousRoute)
        setTransitionDirection(nextDirection)
        transitionTranslateX.stopAnimation()
        transitionTranslateX.setValue(nextDirection === 1 ? 0 : -containerWidth)

        Animated.timing(transitionTranslateX, {
            toValue: nextDirection === 1 ? -containerWidth : 0,
            duration: 260,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start(({ finished }) => {
            if (!finished || animationIdRef.current !== animationId) return

            setTransitionRoute(null)
        })

        previousIndexRef.current = index
    }, [activeRoute, containerWidth, index, routes, transitionTranslateX])

    const handleSwipeTab = useCallback(
        (dx: number, vx: number) => {
            const hasEnoughDistance = Math.abs(dx) > 48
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

    const handleSceneLayout = useCallback(
        (routeKey: string) => (event: LayoutChangeEvent) => {
            const nextHeight = Math.ceil(event.nativeEvent.layout.height)

            setSceneHeights((prev) => {
                if (prev[routeKey] === nextHeight) {
                    return prev
                }

                return {
                    ...prev,
                    [routeKey]: nextHeight,
                }
            })
        },
        [],
    )

    const handleContainerLayout = useCallback((event: LayoutChangeEvent) => {
        const nextWidth = Math.ceil(event.nativeEvent.layout.width)

        setContainerWidth((prev) => {
            if (prev === nextWidth) return prev
            return nextWidth
        })
    }, [])

    const panResponder = useMemo(
        () =>
            PanResponder.create({
                onMoveShouldSetPanResponder: (_, gestureState) => {
                    const { dx, dy } = gestureState

                    return Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2
                },
                onPanResponderRelease: (_, gestureState) => {
                    handleSwipeTab(gestureState.dx, gestureState.vx)
                },
                onPanResponderTerminate: (_, gestureState) => {
                    handleSwipeTab(gestureState.dx, gestureState.vx)
                },
                onPanResponderTerminationRequest: () => true,
            }),
        [handleSwipeTab],
    )

    if (!activeRoute) return null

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
                style={{ minHeight: currentHeight, overflow: 'hidden' }}
                {...panResponder.panHandlers}
            >
                {transitionRoute && containerWidth > 0 ? (
                    <Animated.View
                        style={{
                            width: containerWidth * 2,
                            flexDirection: 'row',
                            transform: [{ translateX: transitionTranslateX }],
                        }}
                    >
                        {transitionDirection === 1 ? (
                            <>
                                <View
                                    style={{ width: containerWidth }}
                                    onLayout={handleSceneLayout(transitionRoute.key)}
                                >
                                    {renderScene({ route: transitionRoute })}
                                </View>
                                <View
                                    style={{ width: containerWidth }}
                                    onLayout={handleSceneLayout(activeRoute.key)}
                                >
                                    {renderScene({ route: activeRoute })}
                                </View>
                            </>
                        ) : (
                            <>
                                <View
                                    style={{ width: containerWidth }}
                                    onLayout={handleSceneLayout(activeRoute.key)}
                                >
                                    {renderScene({ route: activeRoute })}
                                </View>
                                <View
                                    style={{ width: containerWidth }}
                                    onLayout={handleSceneLayout(transitionRoute.key)}
                                >
                                    {renderScene({ route: transitionRoute })}
                                </View>
                            </>
                        )}
                    </Animated.View>
                ) : (
                    <View onLayout={handleSceneLayout(activeRoute.key)}>
                        {renderScene({ route: activeRoute })}
                    </View>
                )}
            </View>
        </View>
    )
}
