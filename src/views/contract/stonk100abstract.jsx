import React from 'react'
import { View, Text } from 'react-native'
import SettingRow from '@/components/SettingRow'
import Button from '@/views/contract/components/button'
export default function Stonk100Abstract({ handleTradePress }) {
    return (
        <View className="flex flex-col justify-between flex-1">
            <View className="flex flex-col gap-[16px] px-4">
                <View className="w-full border border-[--color-border-line] rounded-[8px]">
                    <SettingRow
                        leftContent={{ value: '合约名称', weight: 'bold', color: 'primary' }}
                        rightContent={{ value: '$221.21', weight: 'bold', color: 'primary' }}
                        className="p-4 border-b border-[--color-border-line]"
                    />
                    <SettingRow
                        leftContent={{ value: '前收盘价', weight: 'bold', color: 'primary' }}
                        rightContent={{ value: '$217.90', weight: 'bold', color: 'primary' }}
                        className="p-4 border-b border-[--color-border-line]"
                    />
                    <SettingRow
                        leftContent={{ value: '当日价格范围', weight: 'bold', color: 'primary' }}
                        rightContent={{
                            value: '$217.25 – $223.77',
                            weight: 'bold',
                            color: 'primary',
                        }}
                        className="p-4 border-b border-[--color-border-line]"
                    />
                    <SettingRow
                        leftContent={{ value: '成交量', weight: 'bold', color: 'primary' }}
                        rightContent={{ value: '39.83M', weight: 'bold', color: 'primary' }}
                        className="p-4"
                    />
                </View>
                <View className="w-full border border-[--color-border-line] rounded-[8px]">
                    <SettingRow
                        leftContent={{ value: '市值', weight: 'bold', color: 'primary' }}
                        rightContent={{ value: '$3.27T', weight: 'bold', color: 'primary' }}
                        className="p-4 border-b border-[--color-border-line]"
                    />
                    <SettingRow
                        leftContent={{ value: '股数', weight: 'bold', color: 'primary' }}
                        rightContent={{ value: '15.02B', weight: 'bold', color: 'primary' }}
                        className="p-4 border-b border-[--color-border-line]"
                    />
                    <SettingRow
                        leftContent={{ value: '股息率', weight: 'bold', color: 'primary' }}
                        rightContent={{ value: '2.08%', weight: 'bold', color: 'primary' }}
                        className="p-4 border-b border-[--color-border-line]"
                    />
                    <SettingRow
                        leftContent={{ value: '派息日', weight: 'bold', color: 'primary' }}
                        rightContent={{ value: 'Feb 13, 2025', weight: 'bold', color: 'primary' }}
                        className="p-4"
                    />
                </View>
            </View>

            <View className="pt-4 border-t border-[--color-border-line] px-4">
                <Button
                    title="交易"
                    type="black"
                    isRounded
                    fontColor="--color-text-high"
                    onPress={() => {
                        handleTradePress()
                    }}
                ></Button>
            </View>
        </View>
    )
}
