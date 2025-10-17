import React, { useState, useEffect, useCallback } from 'react'
import Order from '@/views/contract/components/Order'
import { setContractLimitOrderInfo } from '@/store/slices/contractslices.js'
import { useDispatch, useSelector } from 'react-redux'
export default function LimitOrder({
    stopProfitRef,
    closeThePositionRef,
    closeThePositionBuyRef,
    closeThePositionSellRef,
    adjustMarginRef,
    limitOrderChange,
}) {
    const contractLimitOrderInfo = useSelector((state) => state.contract.contractLimitOrderInfo)
    const currentContract = useSelector((state) => state.contract.currentContract)
    const dispatch = useDispatch()

    const handleChangeOrderInputInfo = useCallback(
        (userInputInfo) => {
            dispatch(setContractLimitOrderInfo(userInputInfo))
        },
        [dispatch],
    )

    // 初始化数据
    useEffect(() => {
        if (!contractLimitOrderInfo?.price && currentContract?.price) {
            dispatch(
                setContractLimitOrderInfo({
                    price: currentContract?.price,
                    number: '',
                    leverage: '',
                }),
            )
        }
    }, [currentContract?.price, contractLimitOrderInfo?.price, dispatch])

    return (
        <>
            <Order
                stopProfitRef={stopProfitRef}
                closeThePositionRef={closeThePositionRef}
                closeThePositionBuyRef={closeThePositionBuyRef}
                closeThePositionSellRef={closeThePositionSellRef}
                limitOrderChange={limitOrderChange}
                adjustMarginRef={adjustMarginRef}
                orderType="limit"
                orderInputInfo={contractLimitOrderInfo || {}}
                changeOrderInputInfo={handleChangeOrderInputInfo}
            />
        </>
    )
}
