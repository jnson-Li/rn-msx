import React, { useState, useEffect, useMemo, useCallback } from 'react'
import Order from '@/views/contract/components/Order'
import { setContractMarketOrderInfo } from '@/store/slices/contractslices.js'
import { useDispatch, useSelector } from 'react-redux'
export default function MarketOrder({
    stopProfitRef,
    closeThePositionRef,
    closeThePositionBuyRef,
    closeThePositionSellRef,
    adjustMarginRef,
    posListChange,
}) {
    const contractMarketOrderInfo = useSelector((state) => state.contract.contractMarketOrderInfo)
    const currentContract = useSelector((state) => state.contract.currentContract)

    const dispatch = useDispatch()

    const marketOrderData = useMemo(
        () => ({
            price: currentContract?.price || '',
            number: contractMarketOrderInfo?.number || '',
            leverage: contractMarketOrderInfo?.leverage || '',
        }),
        [currentContract?.price],
    )

    const handleChangeOrderInputInfo = useCallback(
        (userInputInfo) => {
            dispatch(setContractMarketOrderInfo(userInputInfo))
        },
        [dispatch],
    )

    return (
        <>
            <Order
                stopProfitRef={stopProfitRef}
                closeThePositionRef={closeThePositionRef}
                closeThePositionBuyRef={closeThePositionBuyRef}
                closeThePositionSellRef={closeThePositionSellRef}
                adjustMarginRef={adjustMarginRef}
                posListChange={posListChange}
                orderType="market"
                orderInputInfo={marketOrderData}
                changeOrderInputInfo={handleChangeOrderInputInfo}
            />
        </>
    )
}
