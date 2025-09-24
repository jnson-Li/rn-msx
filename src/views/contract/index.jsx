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
import {
    setCurrentContract,
    updateCurrentContractFields,
    updataContractPublicInfo,
} from '@/store/slices/contractslices.js'
import { getStockContractDetailBySymbol } from '@/api/contract'
import { pubSub } from '@/views/contract/utils/pubsub'
import { useTradingData } from '@/hooks/useTradingData'
import { log } from '@react-native-firebase/crashlytics'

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

    const contractSelected = useSelector((state) => state.contract.contractSelected)

    const dispatch = useDispatch()
    const isFocused = useIsFocused()
    const hasProcessedRouteParams = useRef(false)

    const retryCountRef = useRef(0)
    const maxRetries = 3
    const baseDelay = 3000

    const fetchContractDetail = useCallback(
        async (symbol) => {
            if (!symbol) return

            try {
                const res = await getStockContractDetailBySymbol(symbol)
                dispatch(setCurrentContract({ ...res.data }))
            } catch (err) {
                console.log('setCurrentContract>>>>>>>>>>>>>>', err)
            }
        },
        [dispatch],
    )

    useEffect(() => {
        let symbol
        if (route.params?.symbol && !hasProcessedRouteParams.current) {
            symbol = route.params.symbol
            hasProcessedRouteParams.current = true
        } else if (contractSelected) {
            symbol = contractSelected
        } else {
            // 默认值
            symbol = 'AMAT'
        }

        if (symbol) {
            fetchContractDetail(symbol)
        }
    }, [contractSelected, fetchContractDetail, route.params?.symbol])

    const refreshContractList = useCallback(() => {
        if (retryCountRef.current >= maxRetries) {
            console.warn(`已达到最大重试次数（${maxRetries}次），停止轮询`)
            return
        }

        getStockContractPositions({
            PageIndex: 1,
            PageSize: 10000,
        })
            .then((res) => {
                // SetChangePositionLength(res?.data.posList.length)
                console.log('[ 11111111------ ] >')
                dispatch(
                    setContractPublicInfo((prev) => {
                        const currentPositions = prev.myPositions || []
                        const newPositions = res?.data.posList || []

                        // 如果当前没有持仓数据 直接使用新数据
                        if (currentPositions.length === 0) {
                            return {
                                ...prev,
                                balance: res?.data.balance,
                                pnlTotal: res?.data.pnlTotal,
                                myPositions: newPositions,
                            }
                        }

                        // 如果有现有数据 进行合并
                        const mergedPositions = newPositions.map((newPos) => {
                            const existingPos = currentPositions.find(
                                (pos) => pos.posNo === newPos.posNo,
                            )

                            if (existingPos) {
                                // 如果找到对应持仓，保留 pnl、rateReturn、markPrice
                                return {
                                    ...newPos,
                                    pnl: existingPos.pnl, // 盈亏
                                    rateReturn: existingPos.rateReturn, // 回报率
                                    markPrice: existingPos.markPrice, //标记价
                                }
                            }

                            // 新持仓，直接返回新数据
                            return newPos
                        })

                        return {
                            ...prev,
                            balance: res?.data.balance,
                            pnlTotal: res?.data.pnlTotal,
                            myPositions: mergedPositions,
                        }
                    }),
                )
                retryCountRef.current = 0
            })
            .catch((err) => {
                retryCountRef.current += 1
                const delay = baseDelay * Math.pow(2, retryCountRef.current)
                setTimeout(refreshContractList, delay)
                dispatch(
                    setContractPublicInfo((prev) => {
                        return {
                            ...prev,
                            myPositions: [],
                        }
                    }),
                )
            })
    }, [dispatch, setContractPublicInfo])

    useEffect(() => {
        if (!isFocused) {
            retryCountRef.current = 0
            return
        }
        const interval = setInterval(refreshContractList, 4000)
        return () => {
            clearInterval(interval)
            hasProcessedRouteParams.current = false // 重置
            pubSub.clear()
        }
    }, [refreshContractList, isFocused])

    //监听持仓变化
    // useEffect(() => {
    //     loadInitialData()
    // }, [changePositionLength, isFocused])

    return (
        <>
            <TouchableWithoutFeedback
                // keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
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
                    // loadInitialData={loadInitialData}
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
