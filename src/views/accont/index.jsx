import React, { useCallback, useMemo, useRef, ref } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import BottomCard from '@/components/BottomCard'
import { Menu, MenuItem, MenuItemLabel } from '@/components/ui/menu'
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
            <Menu
                placement="bottom"
                offset={5}
                disabledKeys={['Settings']}
                trigger={({ ...triggerProps }) => {
                    return (
                        <Text {...triggerProps} className="text-[red] text-center">
                            Menu
                        </Text>
                    )
                }}
            >
                <MenuItem key="Add account" textValue="Add account">
                    <MenuItemLabel size="sm">Add account</MenuItemLabel>
                </MenuItem>
                <MenuItem key="Community" textValue="Community">
                    <MenuItemLabel size="sm">Community</MenuItemLabel>
                </MenuItem>
                <MenuItem key="Plugins" textValue="Plugins">
                    <MenuItemLabel size="sm">Plugins</MenuItemLabel>
                </MenuItem>
                <MenuItem key="Settings" textValue="Settings">
                    <MenuItemLabel size="sm">Settings</MenuItemLabel>
                </MenuItem>
            </Menu>

            {/* <Button title="点我" onPress={handlePressOpen}></Button> */}
        </View>
    )
}
