import React, { useCallback, useRef } from 'react'
import { View, Text, StyleSheet, Button } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet'

export default function BottomCard({ children }) {
    const bottomSheetRef = useRef(null)
    // callbacks
    const handleSheetChanges = useCallback((index) => {
        // console.log('handleSheetChanges', index)
    }, [])
    const openBottomSheet = () => {
        bottomSheetRef.current?.snapToIndex(1)
    }
    return (
        <GestureHandlerRootView style={styles.container}>
            <BottomSheet
                ref={bottomSheetRef}
                onChange={handleSheetChanges}
                snapPoints={['25%', '50%']}
                enablePanDownToClose={true}

                // backgroundStyle={{ backgroundColor: '#fff', opacity: 1, borderRadius: 20 }}
                // handleStyle={{ borderRadius: 80, height: 0.1 }}
            >
                <BottomSheetView className="flex-1 p-[36] items-center bg-[yellow]">
                    <Text>Awesomesaa 🎉</Text>
                </BottomSheetView>
            </BottomSheet>
            <Button title="Open BottomSheet" onPress={openBottomSheet} />
        </GestureHandlerRootView>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        position: 'absolute',
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
        inset: 0,
        zIndex: 999,
    },
})
