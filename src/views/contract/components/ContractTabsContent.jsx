import React, { useRef, useState } from 'react'
import { View, Text, FlatList, ActivityIndicator } from 'react-native'
import TopTabs from '@/components/Toptabs'
import TabView from '@/components/TabView'
import MyPosition from '@/views/contract/components/MyPosition'
import CurrentCommission from '@/views/contract/components/CurrentCommission'
import HistoryTrade from '@/views/contract/components/HistoryTrade'
import ContractMoneyRate from '@/views/contract/components/ContractMoneyRate'
import ContractHoldingHistory from '@/views/contract/components/ContractHoldingHistory'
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
    leverageRef,
    props,
}) {
    const [loadingMore, setLoadingMore] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [currentTab, setCurrentTab] = useState(0)
    const CurrentCommissionLoadmore = useRef(null)
    const ContractHoldingHistoryLoadmore = useRef(null)
    const HistoryTradeLoadmore = useRef(null)
    const ContractMoneyRateLoadmore = useRef(null)
    const handleTradePress = () => {
        // console.log('交易按钮被点击')
    }

    const handleLoadMore = () => {
        switch (currentTab) {
            case 1:
                CurrentCommissionLoadmore.current?.loadMore()
                break
            case 2:
                ContractHoldingHistoryLoadmore.current?.loadMore()
                break
            case 3:
                HistoryTradeLoadmore.current?.loadMore()
                break
            case 4:
                ContractMoneyRateLoadmore.current?.loadMore()
                break
            default:
                break
        }
    }

    return (
        <FlatList
            contentContainerStyle={{
                flexGrow: 1,
                paddingBottom: 20,
            }}
            data={[1]}
            renderItem={() => (
                <View className="flex-1">
                    <ContractHeader
                        previewContractAssetsRef={previewContractAssetsRef}
                        moneyRateRef={moneyRateRef}
                        switchMarginRef={switchMarginRef}
                        leverageRef={leverageRef}
                        onPressOpen={onPressOpen}
                    />
                    <ContractTrading
                        stopProfitRef={stopProfitRef}
                        closeThePositionRef={closeThePositionRef}
                        closeThePositionBuyRef={closeThePositionBuyRef}
                        closeThePositionSellRef={closeThePositionSellRef}
                        adjustMarginRef={adjustMarginRef}
                    />
                    <View className="px-4">
                        <TopTabs
                            tabs={['我的持仓', '当前委托', '持仓历史', '历史成交', '资金费率']}
                            topTabsText="text-[14px]"
                            shouldAnimate={true}
                            lazyLoad={true}
                            onChange={(index) => setCurrentTab(index)}
                        >
                            <MyPosition
                                stopProfitRef={stopProfitRef}
                                closeThePositionRef={closeThePositionRef}
                                adjustMarginRef={adjustMarginRef}
                            />
                            <CurrentCommission
                                ref={CurrentCommissionLoadmore}
                                loadingMoreState={setLoadingMore}
                            />
                            <ContractHoldingHistory
                                ref={ContractHoldingHistoryLoadmore}
                                loadingMoreState={setLoadingMore}
                            />
                            <HistoryTrade
                                ref={HistoryTradeLoadmore}
                                loadingMoreState={setLoadingMore}
                            />
                            <ContractMoneyRate
                                ref={ContractMoneyRateLoadmore}
                                loadingMoreState={setLoadingMore}
                            />
                        </TopTabs>
                    </View>
                </View>
            )}
            keyExtractor={() => 'static-content'} // 静态内容使用固定key
            showsVerticalScrollIndicator={false}
            onEndReached={handleLoadMore}
            refreshing={refreshing}
            onEndReachedThreshold={0.3}
            onRefresh={() => {
                setRefreshing(true)
                setTimeout(() => {
                    setRefreshing(false)
                }, 1000)
            }}
            ListFooterComponent={
                loadingMore ? <ActivityIndicator size="small" color="#999" /> : null
            }
        />
    )
}
