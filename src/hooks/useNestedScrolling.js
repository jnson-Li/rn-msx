import Animated, {
    useAnimatedRef,
    useAnimatedScrollHandler,
    scrollTo,
    useSharedValue,
    runOnJS,
    useAnimatedReaction,
} from 'react-native-reanimated'

const useNestedScrolling = (outerScrollY, headerHeight, outerRef) => {
    const listRef = useAnimatedRef()
    const prevInnerY = useSharedValue(0)
    const scrollHandler = useAnimatedScrollHandler({
        onScroll: (e) => {
            const y = Math.round(e.contentOffset.y)
            const dy = y - prevInnerY.value
            const hh = Math.round(headerHeight.value)
            prevInnerY.value = y
            console.log('[ 现货y子组件 ] >', y, dy, outerScrollY.value, hh)
            // 向上滚动（dy > 0）驱动外层上推
            if (y > 0 && dy > 0 && outerScrollY.value < hh) {
                const nextOuter = Math.min(hh, outerScrollY.value + dy)
                console.log('[ 现货子组件上滑 ] >', nextOuter)
                scrollTo(outerRef, 0, nextOuter, false)
                outerScrollY.value = nextOuter
                scrollTo(listRef, 0, 0, false)
                prevInnerY.value = 0
                return
            }
            // 向下 overscroll，驱动外层下拉
            if (y < 0 && outerScrollY.value > 0) {
                const nextOuter = Math.max(0, outerScrollY.value + y)
                console.log('[ 现货子组件下拉 ] >', nextOuter)
                scrollTo(outerRef, 0, nextOuter, false)
                outerScrollY.value = nextOuter
                scrollTo(listRef, 0, 0, false)
                prevInnerY.value = 0
                return
            }
        },
    })

    return {
        scrollHandler,
        listRef,
    }
}

export default useNestedScrolling
