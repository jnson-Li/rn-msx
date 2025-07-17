import React, { forwardRef, useContext, use, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import SettingRow from '@/components/SettingRow'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { Pressable, Text, View } from 'react-native'
import { createStockContractOrder } from '@/api/contract.js'
import { useSelector } from 'react-redux'
import { useToast } from '@/hooks/useToast.jsx'

const ContractPositionBuyDialog = forwardRef((props, ref) => {
    const contract = useSelector((state) => state.contract)
    const toast = useToast()
    const createBuyOrder = async () => {
        let params = {
            symbol: contract.currentContract.symbol,
            orderType: contract.contractOrderType === 'limit' ? 1 : 2,
            openType: 1, // 1 开仓 2 平仓
            marginMode: 1, // 保证金模式 1 全仓 2 逐仓
            side: 1,
            leverage: contract.contractUserInfo.leverage, //杠杆倍数
            amt: Number(contract.contractUserInfo.number),
            price: Number(contract.contractUserInfo.price),
        }
        try {
            console.log('params', params)
            const res = await createStockContractOrder(params)
            if (res) {
                //成功之后做的事
                toast.show({
                    message: '买入成功',
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
            } else {
                toast.show({
                    message: '买入失败',
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
            }
        } catch (e) {
            console.warn('买入失败', e)
        }

        ref.current?.close()
    }

    return (
        <BottomCard ref={ref} snapPoints={['40%']}>
            <View className="flex-col gap-[20px] px-3 mb-[20px]">
                <SettingRow
                    leftContent={{
                        value: contract.contractOrderType === 'limit' ? '限价单买入' : '市价单买入',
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
                <View className="flex-row items-center gap-[8px]">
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
                <View className="flex-col gap-[8px]">
                    <SettingRow
                        leftContent={{
                            value: '价格',
                            color: 'grey',
                        }}
                        rightContent={{
                            value:
                                contract.contractOrderType === 'limit'
                                    ? contract.contractUserInfo.price + 'USD'
                                    : '市价',
                            weight: 'bold',
                        }}
                    />
                    <SettingRow
                        leftContent={{
                            value: '数量',
                            color: 'grey',
                        }}
                        rightContent={{
                            value: '1 AAPLE.D',
                            weight: 'bold',
                        }}
                        fontSize="14px"
                        fontWeight="400"
                    />
                    <SettingRow
                        leftContent={{
                            value: '保证金',
                            color: 'grey',
                        }}
                        rightContent={{
                            value: '0.5 USD',
                            weight: 'bold',
                        }}
                    />
                </View>
            </View>
            <View className="px-3 border-t border-[--color-background-primary100] pt-[20px] ">
                <Button
                    title="买入"
                    type="green"
                    isRounded
                    fontColor={'--color-text-white'}
                    onPress={createBuyOrder}
                ></Button>
            </View>
        </BottomCard>
    )
})

export default ContractPositionBuyDialog
