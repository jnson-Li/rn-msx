import React, { useCallback, useRef, useState, forwardRef, useImperativeHandle } from 'react'
import { View, Text, StyleSheet, Pressable, TouchableOpacity } from 'react-native'
import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet'
import { jsTheme } from '@/theme/jstheme'
import { useTheme } from '@/hooks/useTheme'
const BottomCard = forwardRef(({ snapPoints = ['35%'], children }, ref) => {
    const bottomSheetRef = useRef(null)
    const [isOpen, setIsOpen] = useState(false)
    const { theme } = useTheme()

    // console.log('theme', theme)

    useImperativeHandle(ref, () => ({
        open: () => {
            bottomSheetRef.current?.snapToIndex(1)
            setIsOpen(true)
        },
        close: () => {
            bottomSheetRef.current?.close()
            setIsOpen(false)
        },
    }))

    const handleSheetChanges = useCallback((index) => {
        if (index === -1) {
            setIsOpen(false)
        }
    }, [])

    // 点击遮罩关闭
    const handleOverlayPress = () => {
        bottomSheetRef.current?.close()
        setIsOpen(false)
    }

    return (
        <>
            {isOpen && (
                <TouchableOpacity
                    activeOpacity={1}
                    onPress={handleOverlayPress}
                    className="absolute top-0 left-0 right-0 bottom-0 z-999 bg-[rgba(0,0,0,0.3)]"
                >
                    <BottomSheet
                        ref={bottomSheetRef}
                        onChange={handleSheetChanges}
                        snapPoints={snapPoints}
                        enablePanDownToClose={true}
                        index={1}
                        backgroundStyle={{
                            backgroundColor: jsTheme['light'].bgColor,
                            borderRadius: 20,
                        }}
                    >
                        <BottomSheetView className="flex-1 p-[36]">{children}</BottomSheetView>
                    </BottomSheet>
                </TouchableOpacity>
            )}
        </>
    )
})

export default BottomCard
