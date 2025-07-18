import React, { useState, useEffect } from 'react'
import { View, Text } from 'react-native'
import SettingRow from '@/components/SettingRow'
import { getStockContractHistoryOrders } from '@/api/contract'
import { useSelector } from 'react-redux'
import { formatTimestamp } from '@/utils/utils.js'
export default function HistoryTrade() {
    const contract = useSelector((state) => state.contract)
    const [orderList, setOrderList] = useState([])

    const getHistoryOrder = async () => {
        const res = await getStockContractHistoryOrders({
            page: 1,
            pageSize: 10,
            symbol: contract.currentContract.symbol,
        })
        if (res.count === 0) {
            setOrderList([])
        } else {
            setOrderList(res.list)
        }
    }
    useEffect(() => {
        getHistoryOrder()
    }, [contract.currentContract])
    return (
        <View>
            {/* --color-text-down */}
            {orderList?.length > 0 &&
                orderList.map((item) => {
                    return (
                        <View
                            key={item.id}
                            className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mb-[12px]"
                        >
                            <View className="flex-row items-center gap-[8px] mb-[10px]">
                                <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                                    <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                        开多
                                    </Text>
                                </View>
                                <Text className="text-[--color-text] text-[14px] font-[500] ">
                                    {item.symbol}.M.USD
                                </Text>
                                <Text className="text-[--color-text] text-[12px] font-[400] ">
                                    永续
                                </Text>
                                <Text className="text-[--color-text-up] text-[14px] font-[500] ">
                                    全仓3x
                                </Text>
                            </View>
                            <SettingRow
                                leftContent={{
                                    value: '成交均价',
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value: item.avgPrice,
                                    size: 'sm',
                                    weight: 'bold',
                                }}
                                className="py-1"
                            />
                            <SettingRow
                                leftContent={{
                                    value: '数量' + `(${item.symbol})`,
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value: item.vol,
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
                                    value: item.realFee,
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
                                    value: item.realPnl + ' USD',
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
                                    value: formatTimestamp(item.ctime, 'MM-DD HH:mm:ss'),
                                    color: 'weak',
                                    size: 'sm',
                                    weight: 'bold',
                                }}
                                className="py-1"
                            />
                        </View>
                    )
                })}
        </View>
    )
}
