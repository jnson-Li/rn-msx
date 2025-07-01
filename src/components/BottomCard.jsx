import React, { useCallback, useRef, useState, forwardRef, useImperativeHandle } from 'react'
import BottomSheet, {
    BottomSheetView,
    BottomSheetBackdrop,
    BottomSheetScrollView,
} from '@gorhom/bottom-sheet'
import { jsTheme } from '@/theme/jstheme'
import { View } from 'react-native'
import { useSelector } from 'react-redux'

const BottomCard = forwardRef(({ snapPoints, clickisable = true, children }, ref) => {
    const bottomSheetRef = useRef(null)
    const [visible, setVisible] = useState(false)

    const theme = useSelector((state) => state.user.theme)
    useImperativeHandle(ref, () => ({
        open: () => {
            setVisible(true)
        },
        close: () => {
            if (visible) {
                bottomSheetRef.current?.close()
            }
        },
    }))

    const handleSheetChanges = useCallback((index) => {
        if (index === -1) {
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
                            backgroundColor: jsTheme[theme].colorBackgroundWindow,
                            borderRadius: 20,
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
