import { TouchableWithoutFeedback, Keyboard } from 'react-native'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
// import ContractShareDialog from '@/views/contract/components/ContractShareDialog'
import { useSelector, useDispatch } from 'react-redux'
import { useIsFocused } from '@react-navigation/native'
import {
    setCurrentContract,
    startPollingContractInfo,
    stopPollingContractInfo,
} from '@/store/slices/contractslices.js'
import { getStockContractDetailBySymbol } from '@/api/contract'
import { useTradingData } from '@/hooks/useTradingData'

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
    // 数据来源
    // useTradingData()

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
        console.log('[ route.params  ] >', route.params, hasProcessedRouteParams.current)

        if (route.params?.symbol && !hasProcessedRouteParams.current) {
            symbol = route.params.symbol
            hasProcessedRouteParams.current = true
        } else if (contractSelected) {
            symbol = contractSelected
        } else {
            // 默认值
            symbol = 'BTCUSDT' //'AMAT'
        }

        if (symbol) {
            fetchContractDetail(symbol)
        }
    }, [contractSelected, fetchContractDetail, route.params?.symbol])

    useEffect(() => {
        if (!isFocused) return
        return () => {
            hasProcessedRouteParams.current = false
        }
    }, [isFocused])
    // 实时获取合约持仓信息
    // useEffect(() => {
    //     if (!isFocused) return
    //     dispatch(
    //         startPollingContractInfo({
    //             options: { PageIndex: 1, PageSize: 10000 },
    //         }),
    //     )
    //     return () => {
    //         dispatch(stopPollingContractInfo())
    //     }
    // }, [isFocused])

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
                    onPressOpen={() => {
                        bottomCardRef.current?.present()
                    }}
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
            {/* <ContractShareDialog ref={shareDialogRef} /> */}
        </>
    )
}
