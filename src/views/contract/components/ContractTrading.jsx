import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { View } from 'react-native'
import { TopTabsBar } from '@/components/Toptabs'
import { VStack } from '@/components/ui'
import Order from '@/views/contract/components/Order'
import {
    setContractOrderType,
    setContractLimitOrderInfo,
    setContractMarketOrderInfo,
} from '@/store/slices/contractslices.js'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useIsFocused } from '@react-navigation/native'

export default function ContractTrading({
    stopProfitRef,
    closeThePositionRef,
    closeThePositionBuyRef,
    closeThePositionSellRef,
    adjustMarginRef,
    orderCurrencyDialogRef,
    limitOrderChange,
    posListChange,
    pnlTotal,
}) {
    const [tabIndex, setTabIndex] = useState(1) // 默认市价
    const dispatch = useDispatch()
    const isFocused = useIsFocused()
    const { t } = useTranslation()

    const contractLimitOrderInfo = useSelector((state) => state.contract.contractLimitOrderInfo)
    const contractMarketOrderInfo = useSelector((state) => state.contract.contractMarketOrderInfo)
    const currentContract = useSelector((state) => state.contract.currentContract)

    // 页面聚焦且 tab 变化时同步 Redux（切 tab、从其它页返回都会走到这里）
    useEffect(() => {
        if (!isFocused) return
        dispatch(setContractOrderType(tabIndex === 1 ? 'market' : 'limit'))
    }, [isFocused, tabIndex, dispatch])

    const handleChangeLimitOrderInfo = useCallback(
        (userInputInfo) => {
            dispatch(setContractLimitOrderInfo(userInputInfo))
        },
        [dispatch],
    )

    const handleChangeMarketOrderInfo = useCallback(
        (userInputInfo) => {
            dispatch(setContractMarketOrderInfo(userInputInfo))
        },
        [dispatch],
    )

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

    const marketOrderInputInfo = useMemo(
        () => ({
            price: currentContract?.price || '',
            number: contractMarketOrderInfo?.number || '',
            leverage: contractMarketOrderInfo?.leverage || '',
        }),
        [
            currentContract?.price,
            contractMarketOrderInfo?.number,
            contractMarketOrderInfo?.leverage,
        ],
    )

    const orderInputInfo = tabIndex === 0 ? contractLimitOrderInfo || {} : marketOrderInputInfo

    const changeOrderInputInfo =
        tabIndex === 0 ? handleChangeLimitOrderInfo : handleChangeMarketOrderInfo

    return (
        <VStack className="flex-1 px-4">
            <TopTabsBar
                tabs={[
                    t('ok_component_okline_onchart_limit'),
                    t('swaptrade_modal_dialog_option_market'),
                ]}
                topTabsText="text-[16px]"
                border="partial"
                activeIndex={tabIndex}
                shouldAnimate={true}
                onChange={setTabIndex}
            />
            <View className="mt-4 flex-1">
                <Order
                    stopProfitRef={stopProfitRef}
                    closeThePositionRef={closeThePositionRef}
                    closeThePositionBuyRef={closeThePositionBuyRef}
                    closeThePositionSellRef={closeThePositionSellRef}
                    adjustMarginRef={adjustMarginRef}
                    orderCurrencyDialogRef={orderCurrencyDialogRef}
                    limitOrderChange={limitOrderChange}
                    posListChange={posListChange}
                    orderInputInfo={orderInputInfo}
                    changeOrderInputInfo={changeOrderInputInfo}
                />
            </View>
        </VStack>
    )
}
