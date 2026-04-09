import React, {
    useCallback,
    useRef,
    useState,
    useMemo,
    forwardRef,
    useImperativeHandle,
    useEffect,
} from 'react'
import { BottomSheetModal, BottomSheetBackdrop, BottomSheetScrollView } from '@gorhom/bottom-sheet'
import { jsTheme } from '@/theme/jstheme'
import { Dimensions, View } from 'react-native'
import { useSelector, useDispatch } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
const BottomCard = forwardRef(
    (
        {
            snapPoints,
            clickisable = true,
            children,
            handleChanges,
            scrollEnabled = true,
            enableContentPanningGesture = true,
            enableDynamicSizing = true,
        },
        ref,
    ) => {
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
            open: () => {
                if (isAnimating) return
                setIsAnimating(true)
                bottomSheetRef.current?.present()
                setTimeout(() => setIsAnimating(false), 300)
            },
            close: () => {
                if (isAnimating) return
                setIsAnimating(true)
                bottomSheetRef.current?.dismiss()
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
                    style={{
                        backgroundColor: 'rgba(0, 0, 0, 0.6)',
                    }}
                    disappearsOnIndex={-1}
                    appearsOnIndex={0}
                    pressBehavior={clickisable ? 'close' : 'none'}
                    opacity={theme === 'dark' ? 1 : 0.3}
                />
            ),
            [clickisable],
        )

        return (
            <BottomSheetModal
                ref={bottomSheetRef}
                onChange={handleSheetChanges}
                snapPoints={finalSnapPoints}
                enablePanDownToClose={true}
                enableContentPanningGesture={enableContentPanningGesture}
                enableDynamicSizing={enableDynamicSizing}
                maxDynamicContentSize={screenHeight - insets.top - 20}
                keyboardBehavior="interactive"
                handleIndicatorStyle={{
                    backgroundColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.3)' : '#D9D9D9',
                }}
                backgroundStyle={{
                    backgroundColor: theme === 'dark' ? '#141415' : '#ffffff',
                    borderRadius: 25,
                }}
                backdropComponent={renderBackdrop}
            >
                {scrollEnabled ? (
                    <BottomSheetScrollView
                        contentContainerStyle={{
                            paddingBottom: insets.bottom > 0 ? insets.bottom + 20 : 20,
                        }}
                    >
                        {children}
                    </BottomSheetScrollView>
                ) : (
                    <View style={{ paddingBottom: insets.bottom > 0 ? insets.bottom + 20 : 20 }}>
                        {children}
                    </View>
                )}
            </BottomSheetModal>
        )
    },
)

export default BottomCard
