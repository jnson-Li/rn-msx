import { View, Text, Image, Pressable, ScrollView } from 'react-native'
import { useState, useRef, useEffect } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
import Icon from '@/components/Icon'
import { t } from 'i18next'
export default function DealPage() {
    return (
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
            <TopTabs
                tabs={[t('dela_cross_chain_bridge'), t('dela_spot'), t('dela_stonks100')]}
                onChange={(index) => console.log('切换到：', index)}
                className="w-2/3 px-4"
            >
                <View className="flex-1 px-4">
                    <HStack className="items-center justify-between">
                        <HStack space="md" className="items-center justify-between">
                            <View>
                                <Icon size={24} color="--color-text" icon="&#xe605;" />
                            </View>
                            <View className="relative">
                                <Image
                                    source={require('@/assets/images/avatar.png')}
                                    className="w-12 h-12 rounded-full"
                                />
                                <Image
                                    source={require('@/assets/images/small-picture.png')}
                                    className="absolute bottom-0 right-0 w-4 h-4"
                                    resizeMode="contain"
                                />
                            </View>
                            <View>
                                <View className="flex-row items-center">
                                    <Text className="text-[20px] font-bold text-[--color-text] px-2">
                                        TRUMP
                                    </Text>
                                    <Icon size={16} color="--color-text" icon="&#xe606;" />
                                </View>
                                <View className="flex-row items-center">
                                    <Text className="px-2 text-[--color-text]">
                                        6p6xgHyF...i2jfGiPN
                                    </Text>
                                    <Icon size={16} color="--color-text" icon="&#xe624;" />
                                </View>
                            </View>
                            <View className="flex-row items-center justify-center rounded-[4] p-1 border border-[--color-text-subtle-weak] border-solid">
                                <Icon size={20} color="--color-text" icon="&#xe603;" />
                            </View>
                        </HStack>
                        <VStack>
                            <Text className="text-[--color-text] text-[14px]">$16.19</Text>
                            <Text className="text-[--color-text-up] text-[12px]">+5.93%</Text>
                        </VStack>
                    </HStack>
                    <HStack className="bg-[--color-background-primary100] mt-[12px] mb-[8px] p-2 rounded-[4]">
                        <Pressable className="bg-[--color-text-up] py-2 w-1/2 px-3 items-center rounded-[4]">
                            <Text className="text-[--color-text-white]">买入</Text>
                        </Pressable>
                        <Pressable className=" py-2 w-1/2 px-3 items-center rounded-[4]">
                            <Text className="text-[--color-text-subtle]">卖出</Text>
                        </Pressable>
                    </HStack>
                    <HStack className="items-center py-3" space="md">
                        <Text className="text-[--color-text] text-[14px]">金额 (SOL)</Text>
                        <Icon size={16} color="--color-text" icon="&#xe638;" />
                    </HStack>
                    <HStack className="bg-[--color-background-primary100] p-2 py-2 rounded-[6]">
                        <Input
                            variant="outline"
                            size="md"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            className="w-full border-0"
                        >
                            <InputField placeholder="请输入数量" />
                        </Input>
                    </HStack>
                    <HStack className="justify-between py-3">
                        {[25, 25, 25, 25].map((item, index) => (
                            <View
                                key={index}
                                className="px-2 flex-row justify-center w-20 py-1 bg-[--color-background-primary100] rounded-[6]"
                            >
                                <Text className="text-[--color-text-weak] text-[14px]">
                                    {item}%
                                </Text>
                            </View>
                        ))}
                    </HStack>
                    <HStack className="justify-between py-3">
                        <Text className="text-[--color-text-subtle] text-[12px]">余额</Text>
                        <Text className="text-[--color-text] font-[500] text-[12px]">
                            1200.99 SOL
                        </Text>
                    </HStack>
                    <HStack className="py-3">
                        <Pressable className="bg-[--color-text-up] py-3 w-full px-3 items-center rounded-full">
                            <Text className="text-[--color-text-white]">买入 TRUMP</Text>
                        </Pressable>
                    </HStack>
                    <VStack className="py-3">
                        <HStack className="justify-between py-4">
                            <Text className="text-[--color-text-subtle] text-[12px]">获得</Text>
                            <Text className="text-[--color-text] font-[500] text-[12px]">
                                1200.99 TRUMP
                            </Text>
                        </HStack>
                        <HStack className="justify-between">
                            <Text className="text-[--color-text-subtle] text-[12px]">参考汇率</Text>
                            <HStack space="md">
                                <Text className="text-[--color-text] font-[500] text-[12px]">
                                    1 SOL ≈ 10.412196 TRUMP
                                </Text>
                                <Icon size={16} color="--color-text" icon="&#xe605;" />
                            </HStack>
                        </HStack>
                        <HStack className="justify-between py-4">
                            <Text className="text-[--color-text-subtle] text-[12px]">
                                预估网络费用
                            </Text>
                            <Text className="text-[--color-text] font-[500] text-[12px]">
                                $0.00083
                            </Text>
                        </HStack>
                        <HStack className="justify-between">
                            <HStack space="md" className="items-center">
                                <Text className="text-[--color-text-subtle] text-[12px]">滑点</Text>
                                <Icon size={14} color="--color-text" icon="&#xe627;" />
                            </HStack>
                            <HStack space="md">
                                <Text className="text-[--color-text] font-[500] text-[12px]">
                                    0.5%
                                </Text>
                                <Icon size={16} color="--color-text" icon="&#xe657;" />
                            </HStack>
                        </HStack>
                        <HStack className="justify-between py-4">
                            <HStack space="md" className="items-center">
                                <Text className="text-[--color-text-subtle] text-[12px]">
                                    优先费
                                </Text>
                            </HStack>
                            <HStack space="md">
                                <View className="bg-[--color-background-primary100] rounded-[3]">
                                    <Text className="text-[--color-text-weak] px-2 py-1 text-[12px]">
                                        市价
                                    </Text>
                                </View>
                                <Text className="text-[--color-text] font-[500] text-[12px]">
                                    0.12192
                                </Text>
                                <Icon size={16} color="--color-text" icon="&#xe657;" />
                            </HStack>
                        </HStack>
                        <HStack className="justify-between">
                            <HStack space="md" className="items-center">
                                <Text className="text-[--color-text-subtle] text-[12px]">
                                    服务费
                                </Text>
                                <Icon size={14} color="--color-text" icon="&#xe627;" />
                            </HStack>
                            <Text className="text-[--color-text] font-[500] text-[12px]">
                                $0.00
                            </Text>
                        </HStack>
                    </VStack>

                    <TopTabs
                        tabs={['当前委托', '历史交易', '我的仓位']}
                        // onChange={(index) => {}}
                        className="w-2/3"
                        topTabsText="text-[14px]"
                    >
                        <VStack>
                            <Text className="text-[--color-text] text-[14px] font-[500]">
                                我的余额
                            </Text>
                            <HStack className="items-center justify-between py-3">
                                <VStack space="md">
                                    <Text className="text-[--color-text] text-[20px] font-[500]">
                                        $0.00
                                    </Text>
                                    <Text className="text-[--color-text] text-[12px] font-[500]">
                                        总收益/回报率 +$6,797.16 (+91.91%)
                                    </Text>
                                </VStack>
                                <Icon size={16} color="--color-text" icon="&#xe606;" />
                            </HStack>
                        </VStack>

                        <Text>历史交易</Text>

                        <Text>我的仓位</Text>
                    </TopTabs>
                </View>

                <Text>现货</Text>
                <Text>STONKS100</Text>
            </TopTabs>
        </ScrollView>
    )
}
