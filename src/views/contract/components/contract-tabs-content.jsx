import React from 'react'
import { View, Text } from 'react-native'
import TopTabs from '@/components/Toptabs'
import Stonk100Details from '@/views/contract/components/stonk100details'
import Stonk100Abstract from '@/views/contract/components/stonk100abstract'
import Stonk100About from '@/views/contract/components/stonk100about'
import ContractHeader from '@/views/contract/components/contractheader'
import ContractTrading from '@/views/contract/components/contract-trading'
export default function ContractTabsContent({
    onPressOpen,
    stopProfitRef,
    closeThePositionRef,
    closeThePositionBuyRef,
    closeThePositionSellRef,
    previewContractAssetsRef,
    moneyRateRef,
    switchMarginRef,
    props,
}) {
    const handleTradePress = () => {
        // console.log('交易按钮被点击')
    }

    return (
        <View className="flex-1">
            <ContractHeader
                previewContractAssetsRef={previewContractAssetsRef}
                moneyRateRef={moneyRateRef}
                switchMarginRef={switchMarginRef}
                onPressOpen={onPressOpen}
            />
            <ContractTrading
                stopProfitRef={stopProfitRef}
                closeThePositionRef={closeThePositionRef}
                closeThePositionBuyRef={closeThePositionBuyRef}
                closeThePositionSellRef={closeThePositionSellRef}
            />
            {/* <TopTabs
                tabs={['合约交易', '详情', '摘要', '关于']}
                shouldAnimate={true}
                topTabsText="text-[16px]"
                initial={0}
                className="px-4"
                border="partial"
            >   
                <Stonk100Details handleTradePress={handleTradePress} />
                <Stonk100Abstract handleTradePress={handleTradePress} />
                <Stonk100About handleTradePress={handleTradePress} />
            </TopTabs> */}
        </View>
    )
}
