import React, {
    useCallback,
    useRef,
    useState,
    useMemo,
    forwardRef,
    useImperativeHandle,
    useEffect,
} from 'react'
import BottomSheet, {
    BottomSheetView,
    BottomSheetBackdrop,
    BottomSheetScrollView,
} from '@gorhom/bottom-sheet'
import { jsTheme } from '@/theme/jstheme'
import { View, Text, Dimensions } from 'react-native'
import { useSelector, useDispatch } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const BottomCard = forwardRef(
    ({ snapPoints, clickisable = true, children, handleChanges }, ref) => {
        const bottomSheetRef = useRef(null)
        const theme = useSelector((state) => state.user.theme)
        const [isAnimating, setIsAnimating] = useState(false)
        const insets = useSafeAreaInsets()
        const screenHeight = Dimensions.get('window').height
        const keyboardHeight = useSelector((state) => state.globle.keyboardHeight)

        const finalSnapPoints = useMemo(() => {
            return snapPoints.map((point) => {
                if (typeof point === 'string' && point.includes('%')) {
                    const basePercent = parseFloat(point) / 100
                    const extraPercent = keyboardHeight / screenHeight
                    return `${(basePercent + extraPercent) * 100}%`
                }
                if (typeof point === 'number') {
                    return point + keyboardHeight
                }
                return point
            })
        }, [snapPoints, keyboardHeight])

        useImperativeHandle(ref, () => ({
            // 防止重复点击
            open: () => {
                if (isAnimating) return
                setIsAnimating(true)
                bottomSheetRef.current?.snapToIndex(0)
                setTimeout(() => setIsAnimating(false), 300)
            },
            close: () => {
                if (isAnimating) return
                setIsAnimating(true)
                bottomSheetRef.current?.close()
                setTimeout(() => setIsAnimating(false), 300)
            },
        }))

        const handleSheetChanges = useCallback(
            (index) => {
                if (handleChanges) {
                    handleChanges(index >= 0, index)
                }
            },
            [handleChanges],
        )

        const renderBackdrop = useCallback(
            (props) => (
                <BottomSheetBackdrop
                    {...props}
                    disappearsOnIndex={-1}
                    appearsOnIndex={0}
                    pressBehavior={clickisable ? 'close' : 'none'}
                    opacity={0.3}
                />
            ),
            [clickisable],
        )

        return (
            <BottomSheet
                ref={bottomSheetRef}
                onChange={handleSheetChanges}
                snapPoints={finalSnapPoints}
                enablePanDownToClose={true}
                enableContentPanningGesture={true}
                enableDynamicSizing={false}
                index={-1} // 初始状态为关闭
                keyboardBehavior="interactive"
                backgroundStyle={{
                    backgroundColor: jsTheme[theme].bgColor,
                    borderRadius: 10,
                }}
                backdropComponent={renderBackdrop}
            >
                <BottomSheetScrollView
                    contentContainerStyle={{
                        paddingBottom: insets.bottom > 0 ? insets.bottom + 20 : 20,
                    }}
                    className="flex-1"
                >
                    {children}
                </BottomSheetScrollView>
            </BottomSheet>
        )
    },
)

export default BottomCard
