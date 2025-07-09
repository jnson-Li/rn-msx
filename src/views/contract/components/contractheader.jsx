import { View, Text, TouchableOpacity, Pressable } from 'react-native'
import { HStack, VStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'

export default function ContractHeader({ currentContractType, onPressOpen }) {
    return (
        <HStack className="items-center justify-between px-4 pb-4">
            <HStack className="items-center justify-between">
                <Pressable onPress={onPressOpen} className="pr-2">
                    <Icon size={24} color="--color-text" icon="&#xe605;" />
                </Pressable>

                <View>
                    <View className="flex-row items-center">
                        <Text className="text-[20px] font-bold text-[--color-text] px-2">
                            {currentContractType?.symbol}
                        </Text>
                    </View>
                    <View className="flex-row items-center">
                        <Text className="px-2 text-[--color-text]">
                            {currentContractType?.name}
                        </Text>
                        <TouchableOpacity
                            onPress={() => useCopyToClipboard(currentContractType?.name)}
                        >
                            <Icon size={16} color="--color-text" icon="&#xe624;" />
                        </TouchableOpacity>
                    </View>
                </View>
            </HStack>

            <VStack className="items-end">
                <Text className="text-[--color-text] text-[14px]">
                    {'$' + currentContractType?.price}
                </Text>
                <Text className="text-[--color-text-down] text-[12px]">
                    {currentContractType?.upDownsScope}
                </Text>
            </VStack>
        </HStack>
    )
}
