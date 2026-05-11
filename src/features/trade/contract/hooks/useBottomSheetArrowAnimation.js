import { useCallback } from 'react'
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'

const ARROW_SPRING_CONFIG = {
    damping: 18,
    stiffness: 220,
    mass: 0.9,
}

export function useBottomSheetArrowAnimation() {
    const progress = useSharedValue(0)

    const syncArrow = useCallback(
        (visible) => {
            progress.value = withSpring(visible ? 1 : 0, ARROW_SPRING_CONFIG)
        },
        [progress],
    )

    const openArrow = useCallback(() => {
        syncArrow(true)
    }, [syncArrow])

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${progress.value * 180}deg` }],
    }))

    return {
        animatedStyle,
        openArrow,
        syncArrow,
    }
}
