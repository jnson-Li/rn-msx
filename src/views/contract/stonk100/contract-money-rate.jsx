import React from 'react'
import { View } from 'react-native'
import SettingRow from '@/components/SettingRow'

export default function ContractMoneyRate() {
    return (
        <View>
            <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mt-[12px]">
                <SettingRow
                    leftContent={{
                        value: 'USD',
                        color: 'black',
                        size: 'lg',
                    }}
                    rightContent={{
                        value: '2025/03/39 14:58:56',
                        size: 'sm',
                    }}
                    className="py-2"
                />
                <SettingRow
                    leftContent={{
                        value: '合约',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: 'AAPLE.DUSD',
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-2"
                />
                <SettingRow
                    leftContent={{
                        value: '总额',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '-1281',
                        size: 'sm',
                        weight: 'bold',
                        color: 'green',
                    }}
                    className="py-1"
                />
            </View>
            <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mt-[12px]">
                <SettingRow
                    leftContent={{
                        value: 'USD',
                        color: 'black',
                        size: 'lg',
                    }}
                    rightContent={{
                        value: '2025/03/39 14:58:56',
                        size: 'sm',
                    }}
                    className="py-2"
                />
                <SettingRow
                    leftContent={{
                        value: '合约',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: 'AAPLE.DUSD',
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-2"
                />
                <SettingRow
                    leftContent={{
                        value: '总额',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '-1281',
                        size: 'sm',
                        weight: 'bold',
                        color: 'green',
                    }}
                    className="py-1"
                />
            </View>
        </View>
    )
}
