import React from 'react'
import { View, Text } from 'react-native'
import TopTabs from '@/components/Toptabs'
import Stonk100Details from '@/views/contract/components/Stonk100Details'
import Stonk100Abstract from '@/views/contract/components/Stonk100Abstract'
import Stonk100About from '@/views/contract/components/Stonk100About'
import ContractHeader from '@/views/contract/components/ContractHeader'
import ContractTrading from '@/views/contract/components/ContractTrading'
export default function ContractTabsContent({
    onPressOpen,
    stopProfitRef,
    closeThePositionRef,
    closeThePositionBuyRef,
    closeThePositionSellRef,
    previewContractAssetsRef,
    moneyRateRef,
    switchMarginRef,
    adjustMarginRef,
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
                adjustMarginRef={adjustMarginRef}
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
