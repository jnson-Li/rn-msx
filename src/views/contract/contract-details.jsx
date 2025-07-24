import { View, Text, TouchableOpacity, Pressable, ScrollView } from 'react-native'
import { HStack, VStack } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
import Stonk100Details from '@/views/contract/components/Stonk100Details'
import Stonk100Abstract from '@/views/contract/components/Stonk100Abstract'
import Stonk100About from '@/views/contract/components/Stonk100About'
import Icon from '@/components/Icon'
import { useSelector } from 'react-redux'
import { use, useState, useEffect } from 'react'
import navigation from '@/navigation/navigation'
import Tooltip from '@/components/Tooltip'
export default function ContractDetails() {
    const currentContract = useSelector((state) => state.contract.currentContract)
    // console.log('currentContract', currentContract)
    const [isCollection, setIsCollection] = useState(false)

    const handleTradePress = () => {
        navigation.goBack()
    }

    const [visible, setVisible] = useState(false)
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
            <Tooltip
                content="这是一个提示信息这是一个提示信息这是一个提示信息这是一个提示信息这是一个提示信息这是一个提示信息这是一个提示信息这是一个提示信息这是一个提示信息"
                visible={visible}
                placement="bottom"
                backgroundColor="#4a4a4a"
            >
                <TouchableOpacity
                    onPress={() => setVisible(!visible)}
                    style={{ padding: 10, backgroundColor: '#007bff' }}
                >
                    <Text style={{ color: 'white' }}>点击显示Tooltip</Text>
                </TouchableOpacity>
            </Tooltip>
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
