import React, { useState } from 'react'
import { View, Text } from 'react-native'
import TopTabs from '@/components/Toptabs'
import ButtonTabs from '@/components/ButtonTabs'
import { VStack } from '@/components/ui'
import LimitMarketOrder from '@/views/contract/stonk100/limitmarket-order'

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
            <ButtonTabs
                options={['买入/做多', '卖出/做空']}
                initial={buyAndSell}
                type={buyAndSell === 0 ? 'green' : 'red'}
                onChange={(index) => {
                    setBuyAndSell(index)
                }}
            />

            <TopTabs
                tabs={['限价', '市价']}
                topTabsText="text-[16px]"
                rightChildren={
                    <View className="px-2 py-1 border border-[--color-background-primary100] rounded-[4]">
                        <Text className="text-[--color-text] text-[14px]">全仓 1.1x</Text>
                    </View>
                }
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
