import React, { useCallback, useMemo, useRef, ref } from 'react'
import { View, Text, StyleSheet, Button } from 'react-native'
import BottomCard from '@/components/BottomCard'

export default function AccontPage() {
    const bottomCardRef = useRef(null)

    const handlePressOpen = () => {
        bottomCardRef.current?.open()
    }

    return (
        <View className="flex-1 ">
            <Text className="text-[red]">AccontPage</Text>

            <Text>AccontPage</Text>
            <Text>AccontPage</Text>
            <BottomCard ref={bottomCardRef} snapPoints={['25%', '50%']}>
                <Text>BottomCard</Text>
            </BottomCard>

            <Button title="点我" onPress={handlePressOpen}></Button>
        </View>
    )
}
