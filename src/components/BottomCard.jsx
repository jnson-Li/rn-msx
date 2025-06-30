import React, { useCallback, useRef, useState, forwardRef, useImperativeHandle } from 'react'
import BottomSheet, { BottomSheetView, BottomSheetBackdrop } from '@gorhom/bottom-sheet'
import { jsTheme } from '@/theme/jstheme'
import { useTheme } from '@/hooks/useTheme'
import { View } from 'react-native'

const BottomCard = forwardRef(({ snapPoints = ['35%'], clickisable = true, children }, ref) => {
    const bottomSheetRef = useRef(null)
    const [isOpen, setIsOpen] = useState(false)
    const { theme } = useTheme()

    useImperativeHandle(ref, () => ({
        open: () => setIsOpen(true),
        close: () => {
            bottomSheetRef.current?.close()
            setIsOpen(false)
        },
    }))

    const handleSheetChanges = useCallback((index) => {
        if (index === -1) setIsOpen(false)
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
                    // console.log('Backdrop props:', props)
                }}
            />
        ),
        [],
    )

    return (
        <>
            {isOpen && (
                <View className="absolute top-0 bottom-0 left-0 right-0 z-[999]">
                    <BottomSheet
                        ref={bottomSheetRef}
                        onChange={handleSheetChanges}
                        snapPoints={snapPoints}
                        enablePanDownToClose={true}
                        index={isOpen ? 0 : -1}
                        backgroundStyle={{
                            backgroundColor: jsTheme['light'].bgColor,
                            borderRadius: 20,
                        }}
                        backdropComponent={renderBackdrop}
                    >
                        <BottomSheetView className="flex-1 p-[24]">{children}</BottomSheetView>
                    </BottomSheet>
                </View>
            )}
        </>
    )
})

export default BottomCard
