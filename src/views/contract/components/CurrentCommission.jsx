import React, { useState, useEffect } from 'react'
import { View, Text } from 'react-native'
import SettingRow from '@/components/SettingRow'
import { cancelStockContractOrder, getStockContractLimitOrders } from '@/api/contract'
import { useSelector } from 'react-redux'
import { formatTimestamp } from '@/utils/utils.js'
//当前委托
export default function CurrentCommission() {
    const [currentCommissionList, setCurrentCommissionList] = useState([])
    const contract = useSelector((state) => state.contract)
    useEffect(() => {
        getStockContractLimitOrders({
            Symbol: contract.currentContract?.symbol.replace('.M-USD', ''),
            PageIndex: 1,
            PageSize: 10000,
        }).then((res) => {
            console.log('res>>>>>>>>>>>', res)
            setCurrentCommissionList(res.data)
        })
    }, [])

    return (
        <View>
            {currentCommissionList?.length > 0 &&
                currentCommissionList.map((item) => {
                    return (
                        <View
                            key={item.Id}
                            className="bg-[--color-background-primary50] p-[12px] rounded-[16px]"
                        >
                            <View className="flex-row items-center justify-between">
                                <View className="flex-row items-center gap-[8px] mb-[10px]">
                                    <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                                        <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                            开多
                                        </Text>
                                    </View>
                                    <Text className="text-[--color-text] text-[14px] font-[500] ">
                                        {item.Symbol}
                                    </Text>
                                    <Text className="text-[--color-text] text-[12px] font-[400] ">
                                        永续
                                    </Text>
                                    <Text className="text-[--color-text-up] text-[14px] font-[500] ">
                                        全仓3x
                                    </Text>
                                </View>
                                <View className="pb-[2px] pt-[2px] px-3 bg-[--color-background-primary100] rounded-[4px]">
                                    <Text className="text-[--color-text] text-[14px] font-[500] text-center">
                                        撤单
                                    </Text>
                                </View>
                            </View>
                            <SettingRow
                                leftContent={{
                                    value: '挂单价格',
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value: item.price,
                                    size: 'sm',
                                    weight: '500',
                                }}
                                className="py-1"
                            />
                            <SettingRow
                                leftContent={{
                                    value: '数量 ' + `(${item?.symbol})`,
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value: item.vol,
                                    size: 'sm',
                                    weight: '500',
                                }}
                                className="py-1"
                            />
                            <SettingRow
                                leftContent={{
                                    value: '成交数量 ' + `(${item?.symbol})`,
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value: item.triggerType === 1 && '0',
                                    // color: 'green',
                                    size: 'sm',
                                    weight: 'bold',
                                }}
                                className="py-1"
                            />
                            <SettingRow
                                leftContent={{
                                    value: '保证金',
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value: item.orderMargin,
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
                                    value: formatTimestamp(item.ctime, 'YYYY-MM-DD HH:mm:ss'),
                                    weight: 'bold',
                                    size: 'sm',
                                }}
                                className="py-1"
                            />
                        </View>
                    )
                })}

            <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mt-[12px]">
                <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-[8px] mb-[10px]">
                        <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-down] rounded-[4px]">
                            <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                开多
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
                    <View className="pb-[2px] pt-[2px] px-3 bg-[--color-background-primary100] rounded-[4px]">
                        <Text className="text-[--color-text] text-[14px] font-[500] text-center">
                            撤单
                        </Text>
                    </View>
                </View>
                <SettingRow
                    leftContent={{
                        value: '价格',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '121.929',
                        size: 'sm',
                        weight: '500',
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
                        size: 'sm',
                        weight: '500',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '成交数量 (AAPLE)',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '1281',
                        color: 'green',
                        weight: 'bold',
                        size: 'sm',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '类型',
                        color: 'weak',
                    }}
                    rightContent={{
                        value: '现价委托',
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
                        weight: 'bold',
                        size: 'sm',
                    }}
                    className="py-1"
                />
            </View>
        </View>
    )
}
