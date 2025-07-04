import React, { useCallback, useMemo, useRef, ref } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import BottomCard from '@/components/BottomCard'
import SettingRow from '@/components/SettingRow'
import Icon from '@/components/Icon'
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
            <SettingRow
                leftContent={{
                    value: '用户名',
                    icon: <Icon size={12} color="--color-text" icon="&#xe653;" />,
                }}
                rightContent={{ icon: <Icon size={22} color="--color-text" icon="&#xe63e;" /> }}
                className="px-4 py-2"
            />
            {/* <Button title="点我" onPress={handlePressOpen}></Button> */}
        </View>
    )
}
