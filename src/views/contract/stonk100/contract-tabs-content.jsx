import React from 'react'
import { View, Text } from 'react-native'
import TopTabs from '@/components/Toptabs'
import Stonk100Details from '@/views/contract/stonk100/stonk100details'
import Stonk100Abstract from '@/views/contract/stonk100/stonk100abstract'
import Stonk100About from '@/views/contract/stonk100/stonk100about'
import ContractHeader from '@/views/contract/stonk100/contractheader'
import ContractTrading from '@/views/contract/stonk100/contract-trading'
export default function ContractTabsContent({
    onPressOpen,
    stopProfitRef,
    closeThePositionRef,
    closeThePositionBuyRef,
    closeThePositionSellRef,
    props,
}) {
    const handleTradePress = () => {
        // console.log('交易按钮被点击')
    }

    return (
        <View className="flex-1">
            <ContractHeader onPressOpen={onPressOpen} />
            <TopTabs
                tabs={['合约交易', '详情', '摘要', '关于']}
                shouldAnimate={true}
                topTabsText="text-[16px]"
                initial={0}
                className="px-4"
            >
                <ContractTrading
                    stopProfitRef={stopProfitRef}
                    closeThePositionRef={closeThePositionRef}
                    closeThePositionBuyRef={closeThePositionBuyRef}
                    closeThePositionSellRef={closeThePositionSellRef}
                />
                <Stonk100Details handleTradePress={handleTradePress} />
                <Stonk100Abstract handleTradePress={handleTradePress} />
                <Stonk100About handleTradePress={handleTradePress} />
            </TopTabs>
        </View>
    )
}
