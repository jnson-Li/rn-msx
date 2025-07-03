import React, {
    useCallback,
    useRef,
    useState,
    useMemo,
    forwardRef,
    useImperativeHandle,
} from 'react'
import BottomSheet, {
    BottomSheetView,
    BottomSheetBackdrop,
    BottomSheetScrollView,
} from '@gorhom/bottom-sheet'
import { jsTheme } from '@/theme/jstheme'
import { View, Text, Dimensions } from 'react-native'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigation } from '@react-navigation/core'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight'
const BottomCard = forwardRef(({ snapPoints, clickisable = true, children }, ref) => {
    const bottomSheetRef = useRef(null)
    const theme = useSelector((state) => state.user.theme)
    const [visible, setVisible] = useState(false)
    const navigation = useNavigation()
    const insets = useSafeAreaInsets()
    const screenHeight = Dimensions.get('window').height
    const keyboardHeight = useKeyboardHeight()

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
            navigation.setOptions({
                tabBarStyle: { display: 'none' },
            })
        },
        close: () => {
            if (visible) {
                bottomSheetRef.current?.close()
            }
            navigation.setOptions({
                tabBarStyle: { display: 'flex' },
            })
        },
    }))

    const handleSheetChanges = useCallback((index) => {
        console.log('handleSheetChanges', index)
        if (index === -1) {
            navigation.setOptions({
                tabBarStyle: { display: 'flex' },
            })
            setTimeout(() => setVisible(false), 300)
            navigation.setOptions({
                tabBarStyle: { display: 'flex' },
            })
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
                onPress={() => {
                    navigation.setOptions({
                        tabBarStyle: { display: 'flex' },
                    })
                }}
            />
        ),
        [clickisable],
    )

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
})

export default BottomCard
