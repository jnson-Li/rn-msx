import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import SettingRow from '@/components/SettingRow'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { Pressable, Text, View } from 'react-native'
import { useSelector } from 'react-redux'
const ContractMoneyRateDialog = forwardRef((props, ref) => {
    const contractPublicInfo = useSelector((state) => state.contract.contractPublicInfo)
    return (
        <BottomCard ref={ref} snapPoints={['45%']}>
            <View className="flex-col gap-[12px] px-3 mb-[12px]">
                <SettingRow
                    leftContent={{
                        value: '资金费率',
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

                <View className="flex-col gap-[8px]">
                    <SettingRow
                        leftContent={{ value: '资金费率上限/下限', color: 'grey' }}
                        rightContent={{ value: '0.375%/-0.375%', weight: 'bold' }}
                    />
                    <SettingRow
                        leftContent={{ value: '资金费率', color: 'grey' }}
                        rightContent={{
                            value: contractPublicInfo?.fundingRate
                                ? contractPublicInfo?.fundingRate + '%'
                                : '--%',
                            weight: 'bold',
                        }}
                    />
                    <SettingRow
                        leftContent={{ value: '未实现盈亏', color: 'grey' }}
                        rightContent={{ value: '+0.38 USD', weight: 'bold', color: 'green' }}
                    />
                    <Text className="text-[--color-text] text-[14px] font-[400]">
                        每 8 小时收取或支付 1 次资金费，资金费率计算基于近 8
                        小时内每分钟的溢价得出。费率为正，持多仓者支付持空仓者；费率为负，持空仓者支付持多仓者。资金费用
                        = 仓位价值 × 资金费率。
                    </Text>
                </View>
            </View>
            <View className="px-3 border-t border-[--color-background-primary100] pt-[20px] ">
                <Button
                    title="确认"
                    type="black"
                    isRounded
                    fontColor={'--bg-color'}
                    onPress={() => {
                        ref.current?.close()
                    }}
                ></Button>
            </View>
        </BottomCard>
    )
})

export default ContractMoneyRateDialog
