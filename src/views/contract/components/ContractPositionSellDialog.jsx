import React, { forwardRef, useEffect, useMemo, useRef, useState, useImperativeHandle } from 'react'
import Icon from '@/components/Icon'
import SettingRow from '@/components/SettingRow'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { Pressable, Text, View } from 'react-native'
import { useSelector } from 'react-redux'
import { useToast } from '@/hooks/useToast.jsx'
import { createStockContractOrder } from '@/api/contract.js'
import { calculateActualMargin } from '@/views/contract/utils'

const ContractPositionSellDialog = forwardRef((props, ref) => {
    const contract = useSelector((state) => state.contract)
    const leverage = useSelector((state) => state.contract.contractUserConfig?.leverage)
    const currentContract = useSelector((state) => state.contract.currentContract)
    const toast = useToast()
    const bottomSheetRef = useRef(null)
    const [showdata, setShowdata] = useState({
        mode: 'amount',
        totalAmount: 0,
    })
    const createSellOrder = (currentmode) => {
        let params = {
            symbol: contract.currentContract?.symbol.replace('.M-USD', '') || '',
            orderType: contract.contractOrderType === 'limit' ? 1 : 2, // 1 限价单 2 市价单
            openType: 1, // 1 开仓 2 平仓
            marginMode: contract.contractUserConfig?.marginMode, // 保证金模式 1 全仓 2 逐仓
            side: 2,
            leverage: leverage || 1,
            coType: contract.currentContract?.type,
        }
        if (contract.contractOrderType === 'limit') {
            params = {
                ...params,
                price: Number(contract.contractLimitOrderInfo?.price),
            }
        }

        if (currentmode === 'amount') {
            params = {
                ...params,
                amt: calculateActualMargin(Number(showdata.totalAmount), Number(leverage) || 1)
                    .actualMargin,
            }
        }

        if (currentmode === 'number') {
            params = {
                ...params,
                vol:
                    contract.contractOrderType === 'limit'
                        ? Number(contract.contractLimitOrderInfo?.number)
                        : Number(contract.contractMarketOrderInfo?.number),
            }
        }

        if (
            calculateActualMargin(Number(showdata.totalAmount), Number(leverage) || 1)
                .actualMargin < 10
        ) {
            toast.show({
                message: '最小交易量为:10USD',
                type: 'error',
                duration: 2000,
                position: 'top',
                offset: -80,
            })
            return
        }

        createStockContractOrder(params)
            .then((res) => {
                toast.show({
                    message: '合约交易成功',
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
            })
            .catch((error) => {
                console.log('合约交易失败', error, params)

                toast.show({
                    message: '合约交易失败',
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
            })
        showdata.setScroolValue && showdata.setScroolValue(0) // 重置滑块
        bottomSheetRef.current?.close()
    }

    useImperativeHandle(ref, () => ({
        open: (mode, totalAmount, setScroolValue) => {
            setShowdata({
                mode,
                totalAmount,
                setScroolValue,
            })
            // console.log('showdata', mode, totalAmount)

            bottomSheetRef.current?.open()
        },
    }))
    return (
        <BottomCard ref={bottomSheetRef} snapPoints={['40%']}>
            <View className="flex-col gap-[20px] px-3 mb-[20px]">
                <SettingRow
                    leftContent={{
                        value: contract.contractOrderType === 'limit' ? '限价单卖出' : '市价单卖出',
                        size: 'lg',
                        weight: 'bold',
                    }}
                    rightContent={{
                        icon: (
                            <Pressable onPress={() => bottomSheetRef.current?.close()}>
                                <Icon size={22} color="--color-text" icon="&#xe63e;" />
                            </Pressable>
                        ),
                    }}
                />
                <View className="flex-row items-center gap-[8px]">
                    <View
                        className={`pb-[2px] pt-[1px] px-[4px] bg-[--color-text-down] rounded-[4px]`}
                    >
                        <Text className="text-[#fff] text-center text-[12px] font-[600]">空</Text>
                    </View>
                    <Text className="text-[--color-text] text-[14px] font-[500] leading-[20px] ">
                        {currentContract?.symbol}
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
                        leftContent={{ value: '价格', color: 'grey' }}
                        rightContent={{
                            value:
                                contract.contractOrderType === 'limit'
                                    ? contract.contractLimitOrderInfo?.price + 'USD'
                                    : '市价',
                            weight: 'bold',
                        }}
                    />
                    <SettingRow
                        leftContent={{
                            value: showdata.mode === 'amount' ? '金额' : '数量',
                            color: 'grey',
                        }}
                        rightContent={{
                            value:
                                (contract.contractOrderType === 'limit'
                                    ? contract.contractLimitOrderInfo?.number
                                    : contract.contractMarketOrderInfo?.number) +
                                currentContract?.symbol,
                            weight: 'bold',
                        }}
                    />
                    <SettingRow
                        leftContent={{ value: '保证金', color: 'grey' }}
                        rightContent={{
                            value:
                                calculateActualMargin(
                                    Number(showdata.totalAmount),
                                    Number(leverage) || 1,
                                ).actualMargin + ' USD',
                            weight: 'bold',
                        }}
                    />
                </View>
            </View>
            <View className="px-3 border-t border-[--color-background-primary100] pt-[20px] ">
                <Button
                    title="卖出"
                    type="red"
                    isRounded
                    fontColor={'--color-text-white'}
                    onPress={() => createSellOrder(showdata.mode)}
                ></Button>
            </View>
        </BottomCard>
    )
})

export default ContractPositionSellDialog
