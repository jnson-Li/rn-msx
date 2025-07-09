import { View, Text, TouchableOpacity, Pressable } from 'react-native'
import { HStack, VStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { useSelector } from 'react-redux'
export default function ContractHeader({ onPressOpen }) {
    const currentContract = useSelector((state) => state.contract.currentContract)
    // console.log('currentContract', currentContract)
    return (
        <HStack className="items-center justify-between px-4 pb-4">
            <HStack className="items-center justify-between">
                <Pressable onPress={onPressOpen} className="pr-2">
                    <Icon size={24} color="--color-text" icon="&#xe605;" />
                </Pressable>

                <View>
                    <View className="flex-row items-center">
                        <Text className="text-[20px] font-bold text-[--color-text] px-2">
                            {currentContract?.symbol}
                        </Text>
                    </View>
                    <View className="flex-row items-center">
                        <Text className="px-2 text-[--color-text]">{currentContract?.name}</Text>
                        <TouchableOpacity onPress={() => useCopyToClipboard(currentContract?.name)}>
                            <Icon size={16} color="--color-text" icon="&#xe624;" />
                        </TouchableOpacity>
                    </View>
                </View>
            </HStack>

            <VStack className="items-end">
                <Text className="text-[--color-text] text-[14px]">
                    {'$' + currentContract?.price}
                </Text>
                <Text className="text-[--color-text-down] text-[12px]">
                    {currentContract?.upDownsScope}
                </Text>
            </VStack>
        </HStack>
    )
}
