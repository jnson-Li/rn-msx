import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import SettingRow from '@/components/SettingRow'
import BottomCard from '@/components/BottomCard'
import Button from '@/views/contract/components/button'
import { Pressable, Text, View } from 'react-native'
import { Input, InputField } from '@/components/ui'
import DropdownMenu from '@/views/contract/components/dropdownmenu'

const ContractPositionDialog = forwardRef((props, ref) => {
    const options = [
        { key: 'nowPrice', label: '现价' },
        { key: 'marketPrice', label: '市价' },
    ]
    // 委托类型
    const [entrustType, setEntrustType] = useState(options[0])
    const [closeThePositionNumber, setCloseThePositionNumber] = useState('')

    return (
        <BottomCard ref={ref} snapPoints={['55%']}>
            <View>
                <View className="px-3 pb-3 border-b border-[--color-background-primary100]">
                    <SettingRow
                        leftContent={{
                            value: '平仓',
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

                <View className="px-3 mt-[20px] flex-col gap-2">
                    <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center gap-[8px]">
                            <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                                <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                    多
                                </Text>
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
                        <Text className="text-[--color-text-up] text-[16px] font-[500] leading-[20px] ">
                            +8.91%
                        </Text>
                    </View>
                    <View className="flex-row items-center justify-between">
                        <View className="flex-col w-[65%] gap-[8px]">
                            <Text className="text-[--color-text-subtle] text-[14px] font-[500]">
                                价格(USD)
                            </Text>

                            <View className="p-[12px] bg-[--color-background-primary50] rounded-[5px]">
                                <Input
                                    variant="outline"
                                    isDisabled={entrustType.key === 'marketPrice' ? true : false}
                                    isInvalid={false}
                                    isReadOnly={false}
                                    className="w-full border-0 h-[20px] ml-[-8px]"
                                >
                                    <InputField
                                        placeholder={
                                            entrustType.key === 'marketPrice'
                                                ? '市价'
                                                : '输入平仓价格'
                                        }
                                        placeholderTextColor="#afafaf"
                                        className="text-[--color-text]"
                                    />
                                </Input>
                            </View>
                        </View>
                        <View className="flex-col w-[30%] gap-[8px]">
                            <Text className="text-[--color-text-subtle] text-[14px] font-[500]">
                                委托类型
                            </Text>
                            <DropdownMenu
                                trigger={({ ...props }) => (
                                    <Pressable {...props}>
                                        <View className="flex-row items-center justify-between p-[12px] bg-[--color-background-primary50] rounded-[5px]">
                                            <Text className="text-[--color-text] leading-[16px] text-[14px] font-[500]">
                                                {entrustType.label}
                                            </Text>
                                            <Icon size={16} color="--color-text" icon="&#xe638;" />
                                        </View>
                                    </Pressable>
                                )}
                                placement="bottom left"
                                className="bg-[--bg-color]"
                                options={options}
                                defaultSelectedKey="nowPrice"
                                onSelect={(key, opction) => {
                                    setEntrustType(opction)
                                    // console.log('选中:', key, opction)
                                }}
                            />
                        </View>
                    </View>

                    <Text className="text-[--color-text-subtle] text-[14px] font-[500]">
                        数量(USD)
                    </Text>
                    <View className="p-[12px] bg-[--color-background-primary50] rounded-[5px] flex-row items-center justify-between">
                        <Input
                            variant="outline"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            className="w-full border-0 h-[20px] ml-[-8px] flex-1"
                        >
                            <InputField
                                placeholder="输入数量"
                                keyboardType="numeric"
                                maxLength={11}
                                value={closeThePositionNumber}
                                placeholderTextColor="#afafaf"
                                onChangeText={(text) => setCloseThePositionNumber(text)}
                                className="text-[--color-text]"
                            />
                        </Input>
                        <Text className="text-[#4A99E9] text-[14px] font-[400]">全部</Text>
                    </View>
                </View>
                <View
                    className={`border-b border-[--color-background-primary100] mt-[20px] mb-[20px]`}
                ></View>
                <View className="px-3 mb-[20px] ">
                    <Button
                        title="确认"
                        type={closeThePositionNumber ? 'black' : 'disable'}
                        isRounded
                        isDisabled={closeThePositionNumber ? false : true}
                        fontColor={closeThePositionNumber ? '--bg-color' : '--color-text'}
                        onPress={() => {
                            // console.log('确认')
                            ref.current?.close()
                        }}
                    ></Button>
                </View>
            </View>
        </BottomCard>
    )
})

export default ContractPositionDialog
