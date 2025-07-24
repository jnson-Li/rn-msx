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
        const [visible, setVisible] = useState(false)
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
                setVisible(true)
                // bottomSheetRef.current?.open()
            },
            close: () => {
                if (visible) {
                    bottomSheetRef.current?.close()
                }
            },
        }))

        const handleSheetChanges = useCallback((index) => {
            // console.log('handleSheetChanges', index)

            if (index === -1) {
                setTimeout(() => setVisible(false), 50)
            }
        }, [])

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
        useEffect(() => {
            if (handleChanges) {
                handleChanges(visible)
            }
        }, [visible])
        return (
            <>
                {visible && (
                    <View className="absolute top-0 bottom-0 left-0 right-0 z-[999]">
                        <BottomSheet
                            ref={bottomSheetRef}
                            onChange={handleSheetChanges}
                            snapPoints={finalSnapPoints}
                            enablePanDownToClose={true}
                            enableContentPanningGesture={true}
                            enableDynamicSizing={false}
                            index={visible ? 0 : -1}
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
                    </View>
                )}
            </>
        )
    },
)

export default BottomCard
