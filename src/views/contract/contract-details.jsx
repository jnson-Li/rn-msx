import { View, Text, TouchableOpacity, Pressable, ScrollView } from 'react-native'
import { HStack, VStack } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
import Stonk100Details from '@/views/contract/stonk100/stonk100details'
import Stonk100Abstract from '@/views/contract/stonk100/stonk100abstract'
import Stonk100About from '@/views/contract/stonk100/stonk100about'
import Icon from '@/components/Icon'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { useSelector } from 'react-redux'
import { useState } from 'react'
import navigation from '@/navigation/navigation'

export default function ContractDetails() {
    const currentContract = useSelector((state) => state.contract.currentContract)
    // console.log('currentContract', currentContract)
    const [isCollection, setIsCollection] = useState(false)

    const handleTradePress = () => {
        navigation.goBack()
    }
    return (
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}>
            <HStack className="items-center w-full px-4 pt-4 pb-4">
                <Pressable className="pr-2" onPress={handleTradePress}>
                    <Icon size={24} color="--color-text" icon="&#xe623;" />
                </Pressable>
                <View className="flex-1">
                    <View className="flex-row items-center justify-between ">
                        <Pressable>
                            <View className="flex-row items-center gap-[4px]">
                                <Text className="text-[20px] font-bold text-[--color-text]">
                                    {currentContract?.symbol}
                                </Text>
                                <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-background-primary100] rounded-[4px]">
                                    <Text className="text-[--color-text-primary] text-center text-[12px] font-[400]">
                                        永续
                                    </Text>
                                </View>
                                <Icon size={16} color="--color-text" icon="&#xe638;" />
                            </View>
                        </Pressable>
                        <View className="flex-row items-center gap-[16px]">
                            {isCollection ? (
                                <TouchableOpacity onPress={() => setIsCollection(false)}>
                                    <Text className="iconfont text-[--color-text-warning] text-[22px]">
                                        &#xe604;
                                    </Text>
                                </TouchableOpacity>
                            ) : (
                                <TouchableOpacity onPress={() => setIsCollection(true)}>
                                    <Icon size={22} color="--color-text" icon="&#xe603;" />
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>

                    <View className="flex-row items-center gap-[4px]">
                        <Text className="text-[--color-text] text-[14px]">
                            {'$' + currentContract?.price}
                        </Text>
                        <Text className="text-[--color-text-down] text-[12px]">
                            {currentContract?.upDownsScope}
                        </Text>
                    </View>
                </View>
            </HStack>
            <TopTabs
                tabs={['详情', '摘要', '关于']}
                shouldAnimate={true}
                topTabsText="text-[16px]"
                initial={0}
                className="px-4"
                border="partial"
            >
                <Stonk100Details handleTradePress={handleTradePress} />
                <Stonk100Abstract handleTradePress={handleTradePress} />
                <Stonk100About handleTradePress={handleTradePress} />
            </TopTabs>
        </ScrollView>
    )
}
