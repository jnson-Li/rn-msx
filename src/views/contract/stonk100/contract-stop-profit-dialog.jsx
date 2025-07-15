import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import SettingRow from '@/components/SettingRow'
import BottomCard from '@/components/BottomCard'
import Button from '@/views/contract/components/button'
import { Pressable, Text, View } from 'react-native'
import { Input, InputField } from '@/components/ui'

const ContractStopProfitDialog = forwardRef((props, ref) => {
    const [stopProfitNumber, setStopProfitNumber] = useState('') // 止盈价格
    const [stopLossNumber, setStopLossNumber] = useState('') // 止损价格
    return (
        <BottomCard ref={ref} snapPoints={['65%']}>
            <View className="px-3 pb-3 ">
                <View className="pb-[20px]">
                    <SettingRow
                        leftContent={{
                            value: '止盈止损',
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
                <View className="flex-row pb-[20px] items-center gap-[8px]">
                    <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                        <Text className="text-[#fff] text-center text-[12px] font-[600]">多</Text>
                    </View>
                    <Text className="text-[--color-text] text-[14px] font-[500] leading-[20px] ">
                        AAPLE.DUSD
                    </Text>
                    <Text className="text-[--color-text] text-[12px] font-[400] leading-[20px] ">
                        永续
                    </Text>
                    <Text className="text-[--color-text-up] text-[14px] font-[500] leading-[20px] ">
                        全仓3x
                    </Text>
                </View>
                <View className="flex-col gap-[8px] border-b border-[--color-background-primary100] pb-[20px]">
                    <SettingRow
                        leftContent={{
                            value: '开仓价格 (USD)',
                            color: 'grey',
                        }}
                        rightContent={{
                            value: '227349.889',
                            weight: 'bold',
                        }}
                    />
                    <SettingRow
                        leftContent={{
                            value: '市价 (USD)',
                            color: 'grey',
                        }}
                        rightContent={{
                            value: '221249.889',

                            weight: 'bold',
                        }}
                    />
                </View>
                <View className="mt-[20px]">
                    <View className="p-[12px] bg-[--color-background-primary50] rounded-[5px] flex-row items-center justify-between">
                        <Input
                            variant="outline"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            className="w-full border-0 h-[20px] ml-[-8px] flex-1"
                        >
                            <InputField
                                placeholder="止盈触发价格"
                                keyboardType="numeric"
                                maxLength={11}
                                value={stopProfitNumber}
                                placeholderTextColor="#afafaf"
                                onChangeText={(text) => setStopProfitNumber(text)}
                                className="text-[--color-text]"
                            />
                        </Input>
                        <Text className="text-[--color-text] text-[14px] font-[500]">USD</Text>
                    </View>

                    <Text className="text-[--color-text-subtle] text-[12px] font-[400] mt-[8px] ">
                        当价格达到
                        <Text
                            className={`${stopProfitNumber ? 'text-[--color-text] text-[12px] font-[500]' : ''} `}
                        >
                            {' '}
                            {stopProfitNumber ? stopProfitNumber : '--时'}
                        </Text>
                        ，将触发市价止盈委托平仓当前仓位，预期盈亏
                        <Text className="text-[--color-text-up] text-[12px] font-[500]">--USD</Text>
                    </Text>
                </View>
                <View className="mt-[20px] pb-[20px]">
                    <View className="p-[12px] bg-[--color-background-primary50] rounded-[5px] flex-row items-center justify-between">
                        <Input
                            variant="outline"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            className="w-full border-0 h-[20px] ml-[-8px] flex-1"
                        >
                            <InputField
                                placeholder="止损触发价格"
                                keyboardType="numeric"
                                maxLength={11}
                                value={stopLossNumber}
                                placeholderTextColor="#afafaf"
                                onChangeText={(text) => setStopLossNumber(text)}
                                className="text-[--color-text]"
                            />
                        </Input>
                        <Text className="text-[--color-text] text-[14px] font-[500]">USD</Text>
                    </View>

                    <Text className="text-[--color-text-subtle] text-[12px] font-[400] mt-[8px] ">
                        当价格达到
                        <Text
                            className={`${stopLossNumber ? 'text-[--color-text] text-[12px] font-[500]' : ''} `}
                        >
                            {' '}
                            {stopLossNumber ? stopLossNumber : '--时'}
                        </Text>
                        ，将触发市价止损委托平仓当前仓位，预期盈亏
                        <Text className="text-[--color-text-down] text-[12px] font-[500]">
                            --USD
                        </Text>
                    </Text>
                </View>
                <View className="px-3 border-t border-[--color-background-primary100] pt-[20px] ">
                    <Button
                        title="确认"
                        type={stopProfitNumber && stopLossNumber ? 'black' : 'disable'}
                        isDisabled={stopProfitNumber && stopLossNumber ? false : true}
                        isRounded
                        fontColor={
                            stopProfitNumber && stopLossNumber ? '--bg-color' : '--color-text'
                        }
                        onPress={() => {
                            ref.current?.close()
                        }}
                    ></Button>
                </View>
            </View>
        </BottomCard>
    )
})

export default ContractStopProfitDialog
