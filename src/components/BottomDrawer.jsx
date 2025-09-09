import {
    Actionsheet,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
    ActionsheetBackdrop,
} from '@/components/ui/actionsheet'
import { useEffect, useState, useRef, useContext, useCallback } from 'react'
import { HStack, VStack } from '@/components/ui'
import {
    Text,
    View,
    TouchableOpacity,
    StyleSheet,
    useWindowDimensions,
    Dimensions,
} from 'react-native'
import Separator from '@/components/Separator'
import Icon from '@/components/Icon'

const BottomDrawer = ({ title, isOpen = false, snapPoints = 80, close, children }) => {
    return (
        <Actionsheet isOpen={isOpen} snapPoints={[snapPoints]} onClose={close}>
            <ActionsheetBackdrop className="bg-[#444]" />
            <ActionsheetContent className="bg-[--bg-color] border-0">
                <ActionsheetDragIndicatorWrapper>
                    <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                </ActionsheetDragIndicatorWrapper>
                <View className="flex-1">
                    <HStack className="items-center justify-between w-full">
                        <Text className="text-[--color-text] text-[18px] font-[600]">{title}</Text>

                        <TouchableOpacity onPress={() => close()}>
                            <Icon size={20} className=" text-[--color-text]" icon="&#xe63e;" />
                        </TouchableOpacity>
                    </HStack>
                    <Separator />
                    {children}
                </View>
            </ActionsheetContent>
        </Actionsheet>
    )
}
export default BottomDrawer
