import React from 'react'
import { View, Text, Pressable } from 'react-native'
import SettingRow from '@/components/SettingRow'
import { HStack } from '@/components/ui'
export default function ContractHoldingHistory() {
    return (
        <>
            <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mb-3">
                <View className="flex-row justify-between">
                    <View className="flex-row items-center gap-[8px] mb-[10px]">
                        <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                            <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                多
                            </Text>
                        </View>
                        <Text className="text-[--color-text] text-[14px] font-[500] ">
                            AAPLE.DUSD
                        </Text>
                        <Text className="text-[--color-text] text-[12px] font-[400] ">永续</Text>
                        <Text className="text-[--color-text-up] text-[14px] font-[500] ">
                            全仓3x
                        </Text>
                    </View>
                    <Text className="text-[--color-text-weak] text-[14px] font-[400] ">
                        完全平仓
                    </Text>
                </View>
                <SettingRow
                    leftContent={{
                        value: '平仓盈亏',
                        color: 'grey',
                        size: 'sm',
                    }}
                    rightContent={{
                        value: '已平仓量',
                        color: 'grey',
                        size: 'sm',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '0.15',
                        color: 'green',
                        fontSize: 'lg',
                        weight: 'bold',
                    }}
                    rightContent={{
                        value: '348.38 AAPLE.D',
                        color: 'black',
                        weight: 'bold',
                    }}
                    className="pt-1"
                />
                <SettingRow
                    leftContent={{
                        value: '开仓价格/平仓价格',
                        color: 'grey',
                        size: 'sm',
                    }}
                    rightContent={{
                        value: '最大持仓量',
                        color: 'grey',
                        size: 'sm',
                    }}
                    className="pt-2"
                />
                <SettingRow
                    leftContent={{
                        value: '348.38/0.800000',
                        weight: 'bold',
                    }}
                    rightContent={{
                        value: '0.1289',
                        weight: 'bold',
                    }}
                    className="pb-2"
                />
                <SettingRow
                    leftContent={{
                        value: '开仓时间',
                        color: 'grey',
                        size: 'sm',
                    }}
                    rightContent={{
                        value: '2025/03/39 14:58:56',
                        color: 'grey',
                        size: 'sm',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '全部平仓时间',
                        color: 'grey',
                        size: 'sm',
                    }}
                    rightContent={{
                        value: '2025/03/39 14:58:56',
                        color: 'grey',
                        size: 'sm',
                    }}
                />
            </View>
            <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mb-3">
                <View className="flex-row justify-between">
                    <View className="flex-row items-center gap-[8px] mb-[10px]">
                        <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                            <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                多
                            </Text>
                        </View>
                        <Text className="text-[--color-text] text-[14px] font-[500] ">
                            AAPLE.DUSD
                        </Text>
                        <Text className="text-[--color-text] text-[12px] font-[400] ">永续</Text>
                        <Text className="text-[--color-text-up] text-[14px] font-[500] ">
                            全仓3x
                        </Text>
                    </View>
                    <Text className="text-[--color-text-weak] text-[14px] font-[400] ">
                        完全平仓
                    </Text>
                </View>
                <SettingRow
                    leftContent={{
                        value: '平仓盈亏',
                        color: 'grey',
                        size: 'sm',
                    }}
                    rightContent={{
                        value: '已平仓量',
                        color: 'grey',
                        size: 'sm',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '0.15',
                        color: 'green',
                        fontSize: 'lg',
                        weight: 'bold',
                    }}
                    rightContent={{
                        value: '348.38 AAPLE.D',
                        color: 'black',
                        weight: 'bold',
                    }}
                    className="pt-1"
                />
                <SettingRow
                    leftContent={{
                        value: '开仓价格/平仓价格',
                        color: 'grey',
                        size: 'sm',
                    }}
                    rightContent={{
                        value: '最大持仓量',
                        color: 'grey',
                        size: 'sm',
                    }}
                    className="pt-2"
                />
                <SettingRow
                    leftContent={{
                        value: '348.38/0.800000',
                        weight: 'bold',
                    }}
                    rightContent={{
                        value: '0.1289',
                        weight: 'bold',
                    }}
                    className="pb-2"
                />
                <SettingRow
                    leftContent={{
                        value: '开仓时间',
                        color: 'grey',
                        size: 'sm',
                    }}
                    rightContent={{
                        value: '2025/03/39 14:58:56',
                        color: 'grey',
                        size: 'sm',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '全部平仓时间',
                        color: 'grey',
                        size: 'sm',
                    }}
                    rightContent={{
                        value: '2025/03/39 14:58:56',
                        color: 'grey',
                        size: 'sm',
                    }}
                />
            </View>
        </>
    )
}
