import { View, Text, Image, ScrollView, Pressable } from 'react-native'
import { HStack, VStack } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
import StepSelector from '@/components/StepSelector'
import Icon from '@/components/Icon'
import ButtonTabs from '@/components/ButtonTabs'
import SettingRow from '@/components/SettingRow'
import React, { useMemo } from 'react'
import { P, S } from '@expo/html-elements'
export default function ContractPage() {
    return (
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}>
            <TopTabs
                tabs={['STONKS100合约', '代币合约']}
                topTabsText="text-[18px]"
                className="w-full px-4"
                initial={0}
            >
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
                    <TopTabs
                        tabs={['合约交易', '详情', '摘要', '关于']}
                        shouldAnimate={true}
                        topTabsText="text-[16px]"
                        initial={0}
                    >
                        <VStack>
                            <ButtonTabs
                                options={['买入/做多', '卖出/做空']}
                                onChange={(index) => {}}
                            />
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
                                initial={0}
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
                                        <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px]">
                                            <View className="flex-row items-center gap-[8px] mb-[10px]">
                                                <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                                                    <Text className="text-[--color-text] text-center text-[12px] font-[600]">
                                                        多
                                                    </Text>
                                                </View>
                                                <Text className="text-[--color-text] text-[14px] font-[500] ">
                                                    AAPLE.DUSD
                                                </Text>
                                                <Text className="text-[--color-text] text-[12px] font-[400] ">
                                                    永续
                                                </Text>
                                                <Text className="text-[--color-text-up] text-[14px] font-[500] ">
                                                    全仓3x
                                                </Text>
                                            </View>
                                            <SettingRow
                                                leftContent="未实现盈亏"
                                                rightContent="回报率"
                                                color="--color-text-subtle"
                                                fontSize="14px"
                                                fontWeight="400"
                                                className="py-1"
                                            />
                                            <SettingRow
                                                leftContent="-0.15"
                                                rightContent="-8.91%"
                                                color="--color-text-up"
                                                fontSize="16px"
                                                fontWeight="500"
                                                className="py-1"
                                            />
                                            <SettingRow
                                                leftContent="持仓数量 (AAPLE)"
                                                rightContent="保证金"
                                                color="--color-text-subtle"
                                                fontSize="14px"
                                                fontWeight="400"
                                                className="py-1"
                                            />
                                            <SettingRow
                                                leftContent="348.38"
                                                rightContent="0.88888"
                                                color="--color-text"
                                                fontSize="14px"
                                                fontWeight="500"
                                                className="py-1"
                                            />
                                            <SettingRow
                                                leftContent="开仓价格"
                                                rightContent="保证金比率"
                                                color="--color-text-subtle"
                                                fontSize="14px"
                                                fontWeight="400"
                                                className="py-1"
                                            />
                                            <SettingRow
                                                leftContent="0.1289"
                                                rightContent={{
                                                    value: '0.01%',
                                                    color: '--color-text-up',
                                                    fontSize: '14px',
                                                    fontWeight: '500',
                                                }}
                                            />
                                            <SettingRow
                                                leftContent="标记价格"
                                                rightContent="强平价格"
                                                color="--color-text-subtle"
                                                fontSize="14px"
                                                fontWeight="400"
                                                className="py-1"
                                            />
                                            <SettingRow
                                                leftContent="0.80000"
                                                rightContent="121.929"
                                                color="--color-text"
                                                fontSize="14px"
                                                fontWeight="500"
                                                className="py-1"
                                            />
                                            <HStack className="items-center justify-between pt-2">
                                                <Pressable className="w-[48%] bg-[--color-background-primary100] rounded-[8px] p-3">
                                                    <Text className="text-[--color-text] text-center text-[14px]">
                                                        止盈止损
                                                    </Text>
                                                </Pressable>
                                                <Pressable className="w-[48%] bg-[--color-background-primary100] rounded-[8px] p-3">
                                                    <Text className="text-[--color-text] text-center text-[14px]">
                                                        平仓
                                                    </Text>
                                                </Pressable>
                                            </HStack>
                                        </View>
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
                <Text className="px-4">合约</Text>
            </TopTabs>
        </ScrollView>
    )
}
