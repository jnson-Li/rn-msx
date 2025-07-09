import React from 'react'
import { View } from 'react-native'
import SettingRow from '@/components/SettingRow'

export default function ContractAsset() {
    return (
        <View>
            <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mt-[12px]">
                <SettingRow
                    leftContent={{
                        value: '钱包余额',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '229.38 USD',
                        weight: 'bold',
                        size: 'sm',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '合约资产估值',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '21829.38 USD',
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '未实现盈亏',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '0.38 USD',
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-1"
                />
            </View>
        </View>
    )
}
