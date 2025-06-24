import { View, Text, Image, ScrollView, Pressable } from 'react-native'
import { HStack, VStack } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
import StepSelector from '@/components/StepSelector'
import Icon from '@/components/Icon'
export default function ContractPage() {
    return (
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
            <TopTabs tabs={['STONKS100合约', '代币合约']} className="px-4">
                <View className="flex-1 px-4">
                    <HStack className="items-center justify-between pb-4">
                        <HStack space="md" className="items-center justify-between">
                            <View>
                                <Icon size={24} color="--color-text" icon="&#xe605;" />
                            </View>

                            <View>
                                <View className="flex-row items-center">
                                    <Text className="text-[20px] font-bold text-[--color-text] px-2">
                                        AAPL.d
                                    </Text>
                                </View>
                                <View className="flex-row items-center">
                                    <Text className="px-2 text-[--color-text]">
                                        Apple Inc. - Dinari
                                    </Text>
                                    <Icon size={16} color="--color-text" icon="&#xe624;" />
                                </View>
                            </View>
                        </HStack>
                        <VStack className="items-end">
                            <Text className="text-[--color-text] text-[14px]">$16.19</Text>
                            <Text className="text-[--color-text-down] text-[12px]">
                                -$0.08 (-0.04%)
                            </Text>
                        </VStack>
                    </HStack>
                    <TopTabs tabs={['合约交易', '详情', '摘要', '关于']} topTabsText="text-[16px]">
                        <VStack>
                            <HStack className="bg-[--color-background-primary100] mt-[12px] mb-[8px] p-2 rounded-[4]">
                                <Pressable className="bg-[--color-text-up] py-2 w-1/2 px-3 items-center rounded-[4]">
                                    <Text className="text-[--color-text-white]">买入/做多</Text>
                                </Pressable>
                                <Pressable className=" py-2 w-1/2 px-3 items-center rounded-[4]">
                                    <Text className="text-[--color-text-subtle]">卖出/做空</Text>
                                </Pressable>
                            </HStack>
                            <TopTabs
                                tabs={['限价', '市价']}
                                topTabsText="text-[16px]"
                                rightChildren={
                                    <View className="px-2 py-1 border border-[--color-background-primary100] rounded-[4]">
                                        <Text className="text-[--color-text] text-[14px]">
                                            全仓 1.1x
                                        </Text>
                                    </View>
                                }
                            >
                                <VStack>
                                    <Text className="text-[--color-text-primary] text-[14px] font-[500]">
                                        价格 (USD)
                                    </Text>
                                    <VStack space="md" className="flex-row justify-between pt-3">
                                        <View className="bg-[--color-background-primary100]  rounded-[6] flex-1">
                                            <Text className="text-[--color-text] text-[18px] px-2 py-3">
                                                15.12
                                            </Text>
                                        </View>
                                        <View className="bg-[--color-background-primary100]  rounded-[6]">
                                            <Text className="text-[--color-text] text-[14px] px-8 py-3">
                                                最新
                                            </Text>
                                        </View>
                                    </VStack>
                                    <HStack className="justify-between pt-5 pb-3">
                                        <Text className="text-[--color-text-subtle] text-[12px]">
                                            数量 (AAPLE.D)
                                        </Text>
                                        <VStack className="flex-row items-center">
                                            <Icon size={12} color="--color-text" icon="&#xe653;" />
                                            <Text className="text-[--color-text] ml-2 font-[500] text-[12px]">
                                                0 USD
                                            </Text>
                                        </VStack>
                                    </HStack>
                                    <StepSelector steps={['1%', '25%', '50%', '75%', '100%']} />
                                    <VStack className="py-3">
                                        <Text className="text-[--color-text-weak] text-[12px]">
                                            金额均基于当前市场状况估算
                                        </Text>
                                    </VStack>
                                    <View className="py-3">
                                        <Pressable className="bg-[--color-text] py-5 w-full px-3 items-center rounded-full">
                                            <Text className="text-[--bg-color] text-[16px] font-[500]">
                                                连接钱包
                                            </Text>
                                        </Pressable>
                                    </View>
                                    <TopTabs
                                        tabs={['我的持仓', '当前委托', '历史成交', '合约资产']}
                                        topTabsText="text-[14px]"
                                    >
                                        <Text>我的持仓</Text>
                                        <Text>当前委托</Text>
                                        <Text>历史成交</Text>
                                        <Text>合约资产</Text>
                                    </TopTabs>
                                </VStack>
                                <Text>市价</Text>
                            </TopTabs>
                        </VStack>
                        <Text>详情</Text>
                        <Text>摘要</Text>
                        <Text>关于</Text>
                    </TopTabs>
                </View>
                <Text>合约</Text>
            </TopTabs>
        </ScrollView>
    )
}
