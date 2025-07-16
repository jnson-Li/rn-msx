import React, { useState } from 'react'
import { View, Text } from 'react-native'
import TopTabs from '@/components/Toptabs'
import ButtonTabs from '@/components/ButtonTabs'
import { VStack } from '@/components/ui'
import LimitMarketOrder from '@/views/contract/components/limitmarket-order'

export default function ContractTrading({
    stopProfitRef,
    closeThePositionRef,
    closeThePositionBuyRef,
    closeThePositionSellRef,
}) {
    const [tabIndex, setTabIndex] = useState(0)
    const [buyAndSell, setBuyAndSell] = useState(0) // 0 买入 1 卖出
    // console.log('stopProfitRefsss', stopProfitRef)

    return (
        <VStack className="px-4">
            {/* <ButtonTabs
                options={['买入/做多', '卖出/做空']}
                initial={buyAndSell}
                type={buyAndSell === 0 ? 'green' : 'red'}
                onChange={(index) => {
                    setBuyAndSell(index)
                }}
            /> */}

            <TopTabs
                tabs={['限价', '市价']}
                topTabsText="text-[16px]"
                border="partial"
                initial={tabIndex}
                onChange={setTabIndex}
            >
                <LimitMarketOrder
                    stopProfitRef={stopProfitRef}
                    closeThePositionRef={closeThePositionRef}
                    closeThePositionBuyRef={closeThePositionBuyRef}
                    closeThePositionSellRef={closeThePositionSellRef}
                    buyAndSell={buyAndSell}
                    orderType="limit"
                />
                <LimitMarketOrder
                    stopProfitRef={stopProfitRef}
                    closeThePositionRef={closeThePositionRef}
                    closeThePositionBuyRef={closeThePositionBuyRef}
                    closeThePositionSellRef={closeThePositionSellRef}
                    buyAndSell={buyAndSell}
                    orderType="market"
                />
            </TopTabs>
        </VStack>
    )
}
