import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
    PanResponder,
    StyleSheet,
    View,
    type LayoutChangeEvent,
    type PanResponderGestureState,
} from 'react-native'
import PagerView, { type PagerViewOnPageSelectedEvent } from 'react-native-pager-view'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'
import CustomTabBar, { type CustomTabBarRoute, type CustomTabBarTheme } from './CustomTabBar'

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
    fillHeight?: boolean
    shouldBlockSwipe?: () => boolean
}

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
    const pagerRef = useRef<PagerView>(null)
    const pendingIndexRef = useRef<number | null>(null)
    const [containerWidth, setContainerWidth] = useState(0)
    const [renderedRouteKeys, setRenderedRouteKeys] = useState<string[]>([])
    const gestureIntentRef = useRef<'idle' | 'horizontal' | 'vertical'>('idle')

    const activeRoute = routes[index]
    const pagerKey = useMemo(() => routes.map((route) => route.key).join(':'), [routes])

    const ensureRouteRendered = useCallback(
        (routeIndex: number) => {
            const nextIndexes = [routeIndex - 1, routeIndex, routeIndex + 1]
            const nextKeys = nextIndexes
                .map((candidateIndex) => routes[candidateIndex]?.key)
                .filter((key): key is string => Boolean(key))

            if (!nextKeys.length) return

            setRenderedRouteKeys((prev) => {
                const merged = new Set(prev)
                nextKeys.forEach((key) => merged.add(key))
                return Array.from(merged)
            })
        },
        [routes],
    )

    useEffect(() => {
        const availableRouteKeys = new Set(routes.map((route) => route.key))

        setRenderedRouteKeys((prev) => {
            const nextKeys = prev.filter((key) => availableRouteKeys.has(key))

            if (!nextKeys.length && activeRoute) {
                nextKeys.push(activeRoute.key)
            }

            return nextKeys
        })
    }, [activeRoute, routes])

    useEffect(() => {
        ensureRouteRendered(index)
    }, [ensureRouteRendered, index])

    useEffect(() => {
        if (!routes[index]) return

        if (pendingIndexRef.current === index) {
            pendingIndexRef.current = null
            return
        }

        pagerRef.current?.setPageWithoutAnimation(index)
    }, [index, routes])

    const jumpTo = useCallback(
        (key: string) => {
            const nextIndex = routes.findIndex((route) => route.key === key)
            if (nextIndex < 0 || nextIndex === index) return

            ensureRouteRendered(nextIndex)
            pendingIndexRef.current = nextIndex
            pagerRef.current?.setPage(nextIndex)
            onIndexChange(nextIndex)
        },
        [ensureRouteRendered, index, onIndexChange, routes],
    )

    const handleContainerLayout = useCallback((event: LayoutChangeEvent) => {
        const nextWidth = Math.ceil(event.nativeEvent.layout.width)

        setContainerWidth((prev) => {
            if (prev === nextWidth) return prev
            return nextWidth
        })
    }, [])

    const handlePageSelected = useCallback(
        (event: PagerViewOnPageSelectedEvent) => {
            const nextIndex = event.nativeEvent.position
            ensureRouteRendered(nextIndex)

            if (pendingIndexRef.current === nextIndex) {
                pendingIndexRef.current = null
            }

            if (nextIndex !== index) {
                onIndexChange(nextIndex)
            }
        },
        [ensureRouteRendered, index, onIndexChange],
    )

    const shouldCaptureBlockedSwipe = useCallback(
        (gestureState: PanResponderGestureState) => {
            console.log('[ shouldBlockSwipe?.() ] >', shouldBlockSwipe?.())
            if (!shouldBlockSwipe?.()) {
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

    const swipeBlockerResponder = useMemo(
        () =>
            PanResponder.create({
                onStartShouldSetPanResponderCapture: () => {
                    gestureIntentRef.current = 'idle'
                    return false
                },
                onStartShouldSetPanResponder: () => false,
                onMoveShouldSetPanResponderCapture: (_, gestureState) =>
                    shouldCaptureBlockedSwipe(gestureState),
                onMoveShouldSetPanResponder: (_, gestureState) =>
                    shouldCaptureBlockedSwipe(gestureState),
                onPanResponderTerminationRequest: () => true,
                onPanResponderRelease: () => {
                    gestureIntentRef.current = 'idle'
                },
                onPanResponderTerminate: () => {
                    gestureIntentRef.current = 'idle'
                },
                onShouldBlockNativeResponder: () => true,
            }),
        [shouldCaptureBlockedSwipe],
    )

    if (!activeRoute) return null

    return (
        <View style={fillHeight ? styles.fill : undefined}>
            <CustomTabBar
                navigationState={{ index, routes }}
                jumpTo={jumpTo}
                position={undefined as never}
                layout={{ width: containerWidth, height: 0 }}
                theme={tabBarTheme}
            />

            <View
                onLayout={handleContainerLayout}
                style={[styles.scenesViewport, fillHeight ? styles.fill : undefined, { minHeight }]}
                {...swipeBlockerResponder.panHandlers}
            >
                <PagerView
                    key={pagerKey}
                    ref={pagerRef}
                    style={styles.pager}
                    initialPage={index}
                    offscreenPageLimit={1}
                    overdrag={false}
                    onPageSelected={handlePageSelected}
                >
                    {routes.map((route) => {
                        const shouldRenderScene = renderedRouteKeys.includes(route.key)

                        return (
                            <View key={route.key} style={styles.page}>
                                {shouldRenderScene ? (
                                    <View
                                        style={[
                                            styles.scene,
                                            containerWidth > 0 ? { width: containerWidth } : null,
                                        ]}
                                    >
                                        {renderScene({ route })}
                                    </View>
                                ) : null}
                            </View>
                        )
                    })}
                </PagerView>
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
    pager: {
        flex: 1,
    },
    page: {
        flex: 1,
    },
    scene: {
        flex: 1,
    },
})
