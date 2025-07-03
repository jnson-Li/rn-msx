import React, { useCallback, useRef, useState, forwardRef, useImperativeHandle } from 'react'
import BottomSheet, {
    BottomSheetView,
    BottomSheetBackdrop,
    BottomSheetScrollView,
} from '@gorhom/bottom-sheet'
import { jsTheme } from '@/theme/jstheme'
import { View } from 'react-native'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigation } from '@react-navigation/core'

const BottomCard = forwardRef(({ snapPoints, clickisable = true, children }, ref) => {
    const bottomSheetRef = useRef(null)
    const theme = useSelector((state) => state.user.theme)
    const [visible, setVisible] = useState(false)
    const navigation = useNavigation()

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
        if (index === -1) {
            navigation.setOptions({
                tabBarStyle: { display: 'flex' },
            })
            setTimeout(() => setVisible(false), 300)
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
                    console.log('Backdrop props:', props)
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
                        snapPoints={snapPoints}
                        enablePanDownToClose={true}
                        enableContentPanningGesture={false}
                        index={visible ? 0 : -1}
                        backgroundStyle={{
                            backgroundColor: jsTheme[theme].bgColor,
                            borderRadius: 10,
                        }}
                        backdropComponent={renderBackdrop}
                    >
                        <BottomSheetScrollView
                            contentContainerStyle={{ paddingBottom: 20 }}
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
