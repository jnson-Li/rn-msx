import {
    View,
    Text,
    ScrollView,
    Pressable,
    TouchableWithoutFeedback,
    Keyboard,
    Platform,
} from 'react-native'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
import React, { use, useEffect, useMemo, useRef, useState } from 'react'
import { useCountDown } from '@/hooks/useCountDown'
import ContractDialog from '@/views/contract/components/contract-dialog'
import ContractTabsContent from '@/views/contract/components/contract-tabs-content'
import ContractPositionBuyDialog from '@/views/contract/components/contract-position-buy-dialog'
import ContractPositionDialog from '@/views/contract/components/contract-position-dialog'
import ContractPositionSellDialog from '@/views/contract/components/contract-position-sell-dialog'
import ContractStopProfitDialog from '@/views/contract/components/contract-stop-profit-dialog'
import ContractPreviewAssetsDialog from '@/views/contract/components/contract-preview-assets-dialog'
import ContractMoneyRateDialog from '@/views/contract/components/contract-money-rate-dialog'
import ContractSwitchMarginDialog from '@/views/contract/components/contract-switch-margin-dialog'
import { useSelector } from 'react-redux'
export default function ContractPage() {
    const bottomCardRef = useRef(null)
    const closeThePositionRef = useRef(null) // 平仓
    const closeThePositionBuyRef = useRef(null) // 买入
    const closeThePositionSellRef = useRef(null) // 卖出
    const stopProfitRef = useRef(null) // 止盈止损
    const previewContractAssetsRef = useRef(null) //合约资产
    const moneyRateRef = useRef(null) //资金费率
    const switchMarginRef = useRef(null) //切换保证金

    const targetTime = useMemo(() => Date.now() + 18 * 60 * 60 * 1000 + 5 * 60 * 1000, [])
    const { days, hours, minutes, seconds } = useCountDown(targetTime)
    const keyboardHeight = useSelector((state) => state.globle.keyboardHeight)
    // console.log('days', days, hours, minutes, seconds)

    // 是否到交易时间
    const isTradeTime = (time) => {
        // if (Date.now() > time
        return (
            <>
                <VStack className="my-[20px] pt-[8px] pb-[8px] px-3 rounded-[8px] bg-[--background-color-bg-tip]">
                    <VStack className="flex-row   gap-[8px]">
                        <View className="w-[16px] h-[16px] bg-[#febe55]  rounded-full">
                            <Text className="text-[--bg-color] leading-[16px] text-[14px] font-[500] text-center">
                                !
                            </Text>
                        </View>
                        <View className="flex-col mt-[-1px] items-start gap-[8px]">
                            <Text className="text-[--color-text] leading-[16px] text-[14px]  font-[500]">
                                非美国交易时段内
                            </Text>
                            <View className="flex-row items-center gap-[8px]">
                                <Text className="leading-[20px] text-[--color-text] text-[14px] font-[500] ">
                                    开盘倒计时:
                                </Text>
                                <View className="flex-row items-center gap-[4px]">
                                    <View className="bg-[--color-text] rounded-[6px] w-[26px] h-[20px] items-center justify-center flex">
                                        <Text className="text-[--bg-color] text-[14px] font-[500]">
                                            {hours}
                                        </Text>
                                    </View>
                                    <Text className="text-[18px] font-[600] text-[--color-text] relative -top-[1px]">
                                        :
                                    </Text>
                                    <View className="bg-[--color-text] rounded-[6px] w-[26px] h-[20px] items-center justify-center flex">
                                        <Text className="text-[--bg-color] text-[14px] font-[500]">
                                            {minutes}
                                        </Text>
                                    </View>
                                    <Text className="text-[18px] font-[600] text-[--color-text] relative -top-[1px]">
                                        :
                                    </Text>
                                    <View className="bg-[--color-text] rounded-[6px] w-[26px] h-[20px] items-center justify-center flex">
                                        <Text className="text-[--bg-color] text-[14px] font-[500]">
                                            {seconds}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                            <Text className="text-[--color-text] text-[12px] font-[400]">
                                下单的订单将在下一交易时段成交
                            </Text>
                        </View>
                    </VStack>
                </VStack>
                <VStack className="">
                    <Text className="text-[--color-text-weak] text-[12px]">
                        金额均基于当前市场状况估算
                    </Text>
                </VStack>
                <View className="py-3">
                    <Pressable className="bg-[--color-text] py-5 w-full px-3 items-center rounded-full">
                        <Text className="text-[--bg-color] text-[16px] font-[500]">连接钱包</Text>
                    </Pressable>
                </View>
            </>
        )
    }

    return (
        <>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <ScrollView
                    keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
                    contentContainerStyle={{ flexGrow: 1, paddingBottom: keyboardHeight + 20 }}
                >
                    {/* 目前没有代币合约 */}
                    {/* <TopTabs
                        tabs={['STONKS100合约', '代币合约']}
                        topTabsText="text-[18px]"
                        className="w-full px-4"
                        initial={0}
                    >
                        <Text>代币合约</Text>
                    </TopTabs> */}

                    <ContractTabsContent
                        stopProfitRef={stopProfitRef}
                        closeThePositionRef={closeThePositionRef}
                        closeThePositionBuyRef={closeThePositionBuyRef}
                        closeThePositionSellRef={closeThePositionSellRef}
                        previewContractAssetsRef={previewContractAssetsRef}
                        moneyRateRef={moneyRateRef}
                        switchMarginRef={switchMarginRef}
                        onPressOpen={() => bottomCardRef.current?.open()}
                    />
                </ScrollView>
            </TouchableWithoutFeedback>

            <ContractDialog ref={bottomCardRef} />
            <ContractPositionDialog ref={closeThePositionRef} />
            <ContractPositionBuyDialog ref={closeThePositionBuyRef} />
            <ContractPositionSellDialog ref={closeThePositionSellRef} />
            <ContractStopProfitDialog ref={stopProfitRef} />
            <ContractPreviewAssetsDialog ref={previewContractAssetsRef} />
            <ContractMoneyRateDialog ref={moneyRateRef} />
            <ContractSwitchMarginDialog ref={switchMarginRef} />
        </>
    )
}
