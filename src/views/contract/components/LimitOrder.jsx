import React, { useState, useEffect, use } from 'react'
import Order from '@/views/contract/components/Order'
import { setContractLimitOrderInfo } from '@/store/slices/contractslices.js'
import { useDispatch, useSelector } from 'react-redux'
export default function LimitOrder({
    stopProfitRef,
    closeThePositionRef,
    closeThePositionBuyRef,
    closeThePositionSellRef,
    adjustMarginRef,
}) {
    const contractLimitOrderInfo = useSelector((state) => state.contract.contractLimitOrderInfo)
    const currentContract = useSelector((state) => state.contract.currentContract)
    const [limitOrderInfo, setLimitOrderInfo] = useState({
        price: contractLimitOrderInfo?.price || currentContract?.price || '',
        number: contractLimitOrderInfo?.number || '',
        leverage: contractLimitOrderInfo?.leverage || '',
    })

    const dispatch = useDispatch()

    const handleChangeOrderInputInfo = (userInputInfo) => {
        setLimitOrderInfo(userInputInfo)
    }

    useEffect(() => {
        dispatch(setContractLimitOrderInfo(limitOrderInfo))
    }, [limitOrderInfo])

    return (
        <>
            <Order
                stopProfitRef={stopProfitRef}
                closeThePositionRef={closeThePositionRef}
                closeThePositionBuyRef={closeThePositionBuyRef}
                closeThePositionSellRef={closeThePositionSellRef}
                adjustMarginRef={adjustMarginRef}
                orderType="limit"
                orderInputInfo={limitOrderInfo}
                changeOrderInputInfo={handleChangeOrderInputInfo}
            />
        </>
    )
}
