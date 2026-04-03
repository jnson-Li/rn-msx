import React, { use, useState, useEffect } from 'react'
import { View, Text } from 'react-native'
import TopTabs from '@/components/Toptabs'
import ButtonTabs from '@/components/ButtonTabs'
import { VStack } from '@/components/ui'
import LimitOrder from '@/views/contract/components/LimitOrder'
import MarketOrder from '@/views/contract/components/MarketOrder'
import { setContractOrderType } from '@/store/slices/contractslices.js'
import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useIsFocused } from '@react-navigation/native'
export default function ContractTrading({
    stopProfitRef,
    closeThePositionRef,
    closeThePositionBuyRef,
    closeThePositionSellRef,
    adjustMarginRef,
    limitOrderChange,
    posListChange,
    pnlTotal,
}) {
    const [tabIndex, setTabIndex] = useState(1) // 默认市价
    const [buyAndSell, setBuyAndSell] = useState(0) // 0 买入 1 卖出
    const dispatch = useDispatch()
    const isFocused = useIsFocused()
    const { t } = useTranslation()

    useEffect(() => {
        if (!isFocused) return
        dispatch(setContractOrderType(tabIndex === 1 ? 'market' : 'limit'))
    }, [tabIndex, isFocused])

    return (
        <VStack className="flex-1 px-4">
            {/* <ButtonTabs
                options={['买入/做多', '卖出/做空']}
                initial={buyAndSell}
                type={buyAndSell === 0 ? 'green' : 'red'}
                onChange={(index) => {
                    setBuyAndSell(index)
                }}
            /> */}

            <TopTabs
                tabs={[
                    t('ok_component_okline_onchart_limit'),
                    t('swaptrade_modal_dialog_option_market'),
                ]}
                topTabsText="text-[16px]"
                border="partial"
                initial={tabIndex}
                shouldAnimate={true}
                keepMounted
                onChange={setTabIndex}
            >
                <LimitOrder
                    stopProfitRef={stopProfitRef}
                    closeThePositionRef={closeThePositionRef}
                    closeThePositionBuyRef={closeThePositionBuyRef}
                    closeThePositionSellRef={closeThePositionSellRef}
                    adjustMarginRef={adjustMarginRef}
                    // buyAndSell={buyAndSell}
                    limitOrderChange={limitOrderChange}
                />
                <MarketOrder
                    stopProfitRef={stopProfitRef}
                    closeThePositionRef={closeThePositionRef}
                    closeThePositionBuyRef={closeThePositionBuyRef}
                    closeThePositionSellRef={closeThePositionSellRef}
                    adjustMarginRef={adjustMarginRef}
                    posListChange={posListChange}
                    // buyAndSell={buyAndSell}
                />
            </TopTabs>
        </VStack>
    )
}
