import React, { useState, forwardRef } from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import StepSelector from '@/components/StepSelector'
import BottomCard from '@/components/BottomCard'
import SettingRow from '@/components/SettingRow'
import Icon from '@/components/Icon'
import { Pressable } from 'react-native'
import { useTranslation } from 'react-i18next'
import Button from '@/components/Button'

function ContractLeverageDialog(props, ref) {
    const [leverage, setLeverage] = useState(1)

    const handleBottomChanges = (value) => {
        console.log('Bottom changes:', value)
    }

    const leverageAdd = () => {
        // Handle leverage increase logic here
        setLeverage(leverage + 1)
        console.log('Increase leverage')
    }

    const leverageReduce = () => {
        // Handle leverage decrease logic here
        console.log('Decrease leverage')
    }
    return (
        <BottomCard ref={ref} snapPoints={['48%']} handleChanges={handleBottomChanges}>
            <View className="px-3">
                <SettingRow
                    leftContent={{
                        value: '调整杠杆',
                        size: 'lg',
                        weight: 'bold',
                    }}
                    rightContent={{
                        icon: (
                            <Pressable onPress={() => ref.current?.close()}>
                                <Icon size={22} color="--color-text" icon="&#xe63e;" />
                            </Pressable>
                        ),
                    }}
                />
            </View>
            <View className="px-3 mt-[20px] flex-row items-center justify-between">
                <TouchableOpacity
                    className="flex items-center justify-center px-4"
                    // style={{ backgroundColor: 'red' }}
                    onPress={leverageAdd}
                >
                    <Text className="text-[--color-text-subtle] text-[24px] font-[400]">+</Text>
                </TouchableOpacity>
                <Text className="text-[--color-text-subtle] text-[14px] font-[400] mb-[9px]">
                    {leverage}X
                </Text>
                <TouchableOpacity
                    className="flex items-center justify-center px-4"
                    // style={{ backgroundColor: 'red' }}
                    onPress={leverageReduce}
                >
                    <Text className="text-[--color-text-subtle] text-[24px] font-[400]">-</Text>
                </TouchableOpacity>
            </View>
            <View className="px-3">
                <StepSelector
                    steps={[1, 2, 3, 4, 5]}
                    value={leverage}
                    onValueChange={(value) => {
                        console.log('点击按钮时还是触发了', value)
                        setLeverage(value)
                    }}
                />
            </View>
            <View className="mt-[20px] px-3">
                <SettingRow
                    leftContent={{
                        value: '调整杠杆为',
                        color: 'grey',
                        size: 'sm',
                    }}
                    rightContent={{
                        value: 49,
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '当前杠杆',
                        color: 'grey',
                        size: 'sm',
                    }}
                    rightContent={{
                        value: 6,
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-3"
                />
                <SettingRow
                    leftContent={{
                        value: '调整杠杆将同时影响当前仓位和挂单的杠杆',
                        color: 'grey',
                        size: 'sm',
                    }}
                    rightContent={{
                        value: '',
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-1"
                />
            </View>
            <View className="px-3  pt-[20px] ">
                <Button
                    title="确认"
                    type={'black'}
                    // isDisabled={!marginNumber} // 禁用
                    isRounded
                    fontColor="--bg-color"
                    onPress={() => {
                        // handleCorfirm()
                    }}
                ></Button>
            </View>
        </BottomCard>
    )
}

export default forwardRef(ContractLeverageDialog)
