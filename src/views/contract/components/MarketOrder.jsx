import React, { useState, useEffect } from 'react'
import Order from '@/views/contract/components/Order'
import { setContractMarketOrderInfo } from '@/store/slices/contractslices.js'
import { useDispatch, useSelector } from 'react-redux'
export default function MarketOrder({
    stopProfitRef,
    closeThePositionRef,
    closeThePositionBuyRef,
    closeThePositionSellRef,
    adjustMarginRef,
}) {
    const contractMarketOrderInfo = useSelector((state) => state.contract.contractMarketOrderInfo)
    const currentContract = useSelector((state) => state.contract.currentContract)
    const [marketOrderInfo, setMarketOrderInfo] = useState({
        price: contractMarketOrderInfo?.price || currentContract?.price || '',
        number: contractMarketOrderInfo?.number || '',
        leverage: contractMarketOrderInfo?.leverage || '',
    })
    const dispatch = useDispatch()

    const handleChangeOrderInputInfo = (userInputInfo) => {
        setMarketOrderInfo(userInputInfo)
    }

    useEffect(() => {
        dispatch(setContractMarketOrderInfo(marketOrderInfo))
    }, [marketOrderInfo])

    return (
        <>
            <Order
                stopProfitRef={stopProfitRef}
                closeThePositionRef={closeThePositionRef}
                closeThePositionBuyRef={closeThePositionBuyRef}
                closeThePositionSellRef={closeThePositionSellRef}
                adjustMarginRef={adjustMarginRef}
                orderType="market"
                orderInputInfo={marketOrderInfo}
                changeOrderInputInfo={handleChangeOrderInputInfo}
            />
        </>
    )
}
