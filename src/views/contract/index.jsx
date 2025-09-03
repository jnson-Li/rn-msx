import {
    View,
    Text,
    ScrollView,
    Pressable,
    TouchableWithoutFeedback,
    Keyboard,
    Platform,
    FlatList,
} from 'react-native'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useCountDown } from '@/hooks/useCountDown'
import ContractDialog from '@/views/contract/components/ContractDialog'
import ContractTabsContent from '@/views/contract/components/ContractTabsContent'
import ContractPositionBuyDialog from '@/views/contract/components/ContractPositionBuyDialog'
import ContractPositionDialog from '@/views/contract/components/ContractPositionDialog'
import ContractPositionSellDialog from '@/views/contract/components/ContractPositionSellDialog'
import ContractStopProfitDialog from '@/views/contract/components/ContractStopProfitDialog'
import ContractPreviewAssetsDialog from '@/views/contract/components/ContractPreviewAssetsDialog'
import ContractMoneyRateDialog from '@/views/contract/components/ContractMoneyRateDialog'
import ContractSwitchMarginDialog from '@/views/contract/components/ContractSwitchMarginDialog'
import ContractAdjustMarginDialog from '@/views/contract/components/ContractAdjustMarginDialog'
import ContractLeverageDialog from '@/views/contract/components/ContractLeverageDialog'
import ContractShareDialog from '@/views/contract/components/ContractShareDialog'
import { setContractPublicInfo } from '@/store/slices/contractslices.js'
import { getStockContractPositions } from '@/api/contract.js'
import { useSelector, useDispatch } from 'react-redux'
import { useIsFocused } from '@react-navigation/native'
import { setCurrentContract } from '@/store/slices/contractslices.js'
import { getStockContractDetailBySymbol } from '@/api/contract'
import { pubSub } from '@/views/contract/utils/pubsub'
export default function ContractPage({ route }) {
    const bottomCardRef = useRef(null)
    const closeThePositionRef = useRef(null) // 平仓
    const closeThePositionBuyRef = useRef(null) // 买入
    const closeThePositionSellRef = useRef(null) // 卖出
    const stopProfitRef = useRef(null) // 止盈止损
    const previewContractAssetsRef = useRef(null) //合约资产
    const moneyRateRef = useRef(null) //资金费率
    const switchMarginRef = useRef(null) //切换保证金
    const adjustMarginRef = useRef(null) //调整保证金
    const leverageRef = useRef(null) //杠杆倍数
    const shareDialogRef = useRef(null) //分享
    const dispatch = useDispatch()
    const targetTime = useMemo(() => Date.now() + 18 * 60 * 60 * 1000 + 5 * 60 * 1000, [])
    const { days, hours, minutes, seconds } = useCountDown(targetTime)
    const keyboardHeight = useSelector((state) => state.globle.keyboardHeight)
    const contractSelected = useSelector((state) => state.contract.contractSelected)
    // console.log('days', days, hours, minutes, seconds)
    const isFocused = useIsFocused()
    const retryCountRef = useRef(0)
    const maxRetries = 3 // 最大重试次数
    const baseDelay = 3000
    const [hasInitialized, setHasInitialized] = useState(false);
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
    useEffect(() => {
        let symbol;
        if (!hasInitialized) {
            // 第一次进入：优先使用路由参数
            symbol = route.params?.symbol || contractSelected;
            setHasInitialized(true);         
        } else {
            // 后续更新：只使用 contractSelected
            symbol = contractSelected;       
        }
        if (symbol) {
            getStockContractDetailBySymbol(symbol).then((res) => {
                const { baseSymbol, diffValue, favoriteId, holdMarginRate, is_favorite, leverTypes, price, name, quoteSymbol, symbol, unitQuantity, upDownsScope, type, volPrecision } = res.data
                dispatch(setCurrentContract({
                    baseSymbol,
                    diffValue,
                    favoriteId,
                    holdMarginRate,
                    is_favorite,
                    leverTypes,
                    price,
                    name,
                    quoteSymbol,
                    symbol,
                    unitQuantity,
                    upDownsScope,
                    type,
                    volPrecision
                }))
            }).catch((err) => {
                console.log('setCurrentContract>>>>>>>>>>>>>>', err);
            })
        }

    }, [contractSelected])

    const refreshContractList = useCallback(() => {
        if (retryCountRef.current >= maxRetries) {
            console.warn(`已达到最大重试次数（${maxRetries}次），停止轮询l`)
            return
        }

        getStockContractPositions({
            coType: 1,
            PageIndex: 1,
            PageSize: 10000,
        })
            .then((res) => {
                dispatch(
                    setContractPublicInfo((prev) => {
                        return {
                            ...prev,
                            balance: res?.data.balance,
                            pnlTotal: res?.data.pnlTotal,
                            myPositions: res?.data.posList,
                        }
                    }),
                )
                retryCountRef.current = 0
            })
            .catch((err) => {
                retryCountRef.current += 1
                const delay = baseDelay * Math.pow(2, retryCountRef.current)
                setTimeout(refreshContractList, delay)
            })
    }, [dispatch, setContractPublicInfo])

    useEffect(() => {
        if (!isFocused) {
            retryCountRef.current = 0
            return
        }
        refreshContractList()
        const interval = setInterval(refreshContractList, 3000)
        return () => {
            clearInterval(interval)
            pubSub.clear()
        }
    }, [refreshContractList, isFocused])

    return (
        <>
            <TouchableWithoutFeedback
                keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
                onPress={Keyboard.dismiss}
            >
                <ContractTabsContent
                    stopProfitRef={stopProfitRef}
                    closeThePositionRef={closeThePositionRef}
                    closeThePositionBuyRef={closeThePositionBuyRef}
                    closeThePositionSellRef={closeThePositionSellRef}
                    previewContractAssetsRef={previewContractAssetsRef}
                    moneyRateRef={moneyRateRef}
                    switchMarginRef={switchMarginRef}
                    adjustMarginRef={adjustMarginRef}
                    leverageRef={leverageRef}
                    shareDialogRef={shareDialogRef}
                    onPressOpen={() => bottomCardRef.current?.snapToIndex(0)}
                />
            </TouchableWithoutFeedback>

            <ContractDialog ref={bottomCardRef} />
            <ContractPositionDialog ref={closeThePositionRef} />
            <ContractPositionBuyDialog ref={closeThePositionBuyRef} />
            <ContractPositionSellDialog ref={closeThePositionSellRef} />
            <ContractStopProfitDialog ref={stopProfitRef} />
            <ContractPreviewAssetsDialog ref={previewContractAssetsRef} />
            <ContractMoneyRateDialog ref={moneyRateRef} />
            <ContractSwitchMarginDialog ref={switchMarginRef} />
            <ContractAdjustMarginDialog ref={adjustMarginRef} />
            <ContractLeverageDialog ref={leverageRef} />
            <ContractShareDialog ref={shareDialogRef} />
        </>
    )
}
