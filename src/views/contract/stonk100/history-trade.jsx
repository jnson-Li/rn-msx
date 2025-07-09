import React from 'react'
import { View, Text } from 'react-native'
import SettingRow from '@/components/SettingRow'

export default function HistoryTrade() {
    return (
        <View>
            <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px]">
                <View className="flex-row items-center gap-[8px] mb-[10px]">
                    <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                        <Text className="text-[#fff] text-center text-[12px] font-[600]">开多</Text>
                    </View>
                    <Text className="text-[--color-text] text-[14px] font-[500] ">AAPLE.DUSD</Text>
                    <Text className="text-[--color-text] text-[12px] font-[400] ">永续</Text>
                    <Text className="text-[--color-text-up] text-[14px] font-[500] ">全仓3x</Text>
                </View>
                <SettingRow
                    leftContent={{
                        value: '成交均价',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '121.929',
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '数量 (AAPLE)',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '121.929',
                        weight: 'bold',
                        size: 'sm',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '手续费',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '1281',
                        weight: 'bold',
                        size: 'sm',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '已实现盈亏',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '-3.94 USD',
                        color: 'red',
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '时间',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '02-16 15:15:22',
                        color: 'weak',
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-1"
                />
            </View>
            <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mt-[12px]">
                <View className="flex-row items-center gap-[8px] mb-[10px]">
                    <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-down] rounded-[4px]">
                        <Text className="text-[#fff] text-center text-[12px] font-[600]">开多</Text>
                    </View>
                    <Text className="text-[--color-text] text-[14px] font-[500] ">AAPLE.DUSD</Text>
                    <Text className="text-[--color-text] text-[12px] font-[400] ">永续</Text>
                    <Text className="text-[--color-text-up] text-[14px] font-[500] ">全仓3x</Text>
                </View>
                <SettingRow
                    leftContent={{
                        value: '成交均价',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '121.929',
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '数量 (AAPLE)',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '121.929',
                        weight: 'bold',
                        size: 'sm',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '手续费',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '1281',
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '已实现盈亏',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '-3.94 USD',
                        color: 'red',
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '时间',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '02-16 15:15:22',
                        color: 'weak',
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-1"
                />
            </View>
        </View>
    )
}
