import React, { useState } from 'react'
import { View, Text, Pressable } from 'react-native'
import SettingRow from '@/components/SettingRow'
import { HStack } from '@/components/ui'

export default function MyPosition({ stopProfitRef, closeThePositionRef }) {
    return (
        <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px]">
            <View className="flex-row items-center gap-[8px] mb-[10px]">
                <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                    <Text className="text-[#fff] text-center text-[12px] font-[600]">多</Text>
                </View>
                <Text className="text-[--color-text] text-[14px] font-[500] ">AAPLE.DUSD</Text>
                <Text className="text-[--color-text] text-[12px] font-[400] ">永续</Text>
                <Text className="text-[--color-text-up] text-[14px] font-[500] ">全仓3x</Text>
            </View>
            <SettingRow
                leftContent={{
                    value: '未实现盈亏',
                    color: 'grey',
                    size: 'sm',
                }}
                rightContent={{
                    value: '回报率',
                    color: 'grey',
                    size: 'sm',
                }}
                className="py-1"
            />
            <SettingRow
                leftContent={{
                    value: '-0.15',
                    color: 'green',
                    fontSize: 'lg',
                    weight: 'bold',
                }}
                rightContent={{
                    value: '-8.91%',
                    color: 'green',
                    fontSize: 'lg',
                    weight: 'bold',
                }}
                className="py-1"
            />
            <SettingRow
                leftContent={{
                    value: '持仓数量 (AAPLE)',
                    color: 'grey',
                    size: 'sm',
                }}
                rightContent={{
                    value: '保证金',
                    color: 'grey',
                    size: 'sm',
                }}
                className="py-1"
            />
            <SettingRow
                leftContent={{
                    value: '348.38',
                    weight: 'bold',
                }}
                rightContent={{
                    value: '0.1289',
                    weight: 'bold',
                }}
                className="py-1"
            />
            <SettingRow
                leftContent={{
                    value: '开仓价格',
                    color: 'grey',
                    size: 'sm',
                }}
                rightContent={{
                    value: '保证金比率',
                    color: 'grey',
                    size: 'sm',
                }}
                className="py-1"
            />
            <SettingRow
                leftContent={{
                    value: '0.1289',
                    weight: 'bold',
                }}
                rightContent={{
                    value: '0.01%',
                    color: 'green',
                    weight: 'bold',
                }}
            />
            <SettingRow
                leftContent={{
                    value: '标记价格',
                    color: 'grey',
                    size: 'sm',
                }}
                rightContent={{
                    value: '强平价格',
                    color: 'grey',
                    size: 'sm',
                }}
                className="py-1"
            />

            <SettingRow
                leftContent={{
                    value: '0.80000',
                    weight: 'bold',
                }}
                rightContent={{
                    value: '121.929',
                    weight: 'bold',
                }}
                className="py-1"
            />
            <HStack className="items-center justify-between pt-2">
                <Pressable
                    onPress={() => stopProfitRef.current?.open()}
                    className="w-[48%] bg-[--color-background-primary100] rounded-[8px] p-3"
                >
                    <Text className="text-[--color-text] text-center text-[14px]">止盈止损</Text>
                </Pressable>
                <Pressable
                    onPress={() => closeThePositionRef.current?.open()}
                    className="w-[48%] bg-[--color-background-primary100] rounded-[8px] p-3"
                >
                    <Text className="text-[--color-text] text-center text-[14px]">平仓</Text>
                </Pressable>
            </HStack>
        </View>
    )
}
