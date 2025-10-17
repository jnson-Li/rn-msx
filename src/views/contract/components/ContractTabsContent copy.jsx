import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react'
import { View, Text, FlatList, ActivityIndicator, Image } from 'react-native'
import TopTabs from '@/components/Toptabs'
import MyPosition from '@/views/contract/components/MyPosition'
import CurrentCommission from '@/views/contract/components/CurrentCommission'
import HistoryTrade from '@/views/contract/components/HistoryTrade'
import ContractMoneyRate from '@/views/contract/components/ContractMoneyRate'
import ContractHoldingHistory from '@/views/contract/components/ContractHoldingHistory'
import ContractHeader from '@/views/contract/components/ContractHeader'
import ContractTrading from '@/views/contract/components/ContractTrading'
import { getStockContractLimitOrders } from '@/api/contract'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useIsFocused } from '@react-navigation/native'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { log } from '@react-native-firebase/crashlytics'

const MemoizedContractHeader = React.memo(ContractHeader)
const MemoizedContractTrading = React.memo(ContractTrading)
const MemoizedMyPosition = React.memo(MyPosition)
const MemoizedCurrentCommission = React.memo(CurrentCommission)
const MemoizedContractHoldingHistory = React.memo(ContractHoldingHistory)
const MemoizedHistoryTrade = React.memo(HistoryTrade)
const MemoizedContractMoneyRate = React.memo(ContractMoneyRate)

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
    shareDialogRef,
    props,
}) {
    const theme = useSelector((state) => state.user.theme)
    const symbol = useSelector((state) => state.contract.currentContract?.symbol)
    const [loadingMore, setLoadingMore] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [currentTab, setCurrentTab] = useState(0)
    const CurrentCommissionLoadmore = useRef(null)
    const ContractHoldingHistoryLoadmore = useRef(null)
    const HistoryTradeLoadmore = useRef(null)
    const ContractMoneyRateLoadmore = useRef(null)

    const [badge0Count, setBadge0Count] = useState(0) // 我的持仓
    const [badge1Count, setBadge1Count] = useState(0) // 当前持仓
    const [currentCommissionList, setCurrentCommissionList] = useState([]) // 当前委托列表

    const { t } = useTranslation()
    const isFocused = useIsFocused()

    const tabs = useMemo(
        () => [
            t('stonks_my_token'),
            t('ok_component_okline_trade_settings_show_order_line') + ' (' + badge1Count + ')',
            t('stonks_position_history'),
            t('stonks_trade_history'),
            t('stonks_funding_rate'),
        ],
        [t, badge0Count, badge1Count],
    )
    const handleTradePress = () => {
        // console.log('交易按钮被点击')
    }

    const handleLoadMore = () => {
        switch (currentTab) {
            case 1:
                // CurrentCommissionLoadmore.current?.loadMore() // 这里注释掉是因为当前委托没有分页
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

    console.log('刷新了')

    const handleRefresh = () => {
        switch (currentTab) {
            case 1:
                currentPositionList()
                break
            case 2:
                ContractHoldingHistoryLoadmore.current
                    ?.refresh()
                    .then((onRefresh) => {
                        setRefreshing(true)
                        onRefresh()
                    })
                    .finally(() => setRefreshing(false))
                break
            case 3:
                HistoryTradeLoadmore.current
                    ?.refresh()
                    .then((onRefresh) => {
                        setRefreshing(true)
                        onRefresh()
                    })
                    .finally(() => setRefreshing(false))
                break
            case 4:
                ContractMoneyRateLoadmore.current
                    ?.refresh()
                    .then((onRefresh) => {
                        setRefreshing(true)
                        onRefresh()
                    })
                    .finally(() => setRefreshing(false))
                break
            default:
                break
        }
    }

    const currentPositionList = () => {
        // getStockContractLimitOrders({ page: 1, pageSize: 100 })
        //     .then((res) => {
        //         setBadge1Count(res.data?.length || 0)
        //         setCurrentCommissionList(res.data || [])
        //         return Promise.resolve(res)
        //     })
        //     .catch((err) => {
        //         return Promise.reject(err)
        //     })
    }

    // useEffect(() => {
    //     currentPositionList()
    // }, [])

    return (
        <FlatList
            contentContainerStyle={{
                flexGrow: 1,
                paddingBottom: 20,
            }}
            data={[1]}
            renderItem={() => (
                <View className="flex-1">
                    <View className="px-4">
                        <MemoizedContractHeader
                            previewContractAssetsRef={previewContractAssetsRef}
                            moneyRateRef={moneyRateRef}
                            switchMarginRef={switchMarginRef}
                            leverageRef={leverageRef}
                            onPressOpen={onPressOpen}
                            isFocused={isFocused}
                            symbol={symbol}
                        />
                    </View>
                    <MemoizedContractTrading
                        stopProfitRef={stopProfitRef}
                        closeThePositionRef={closeThePositionRef}
                        closeThePositionBuyRef={closeThePositionBuyRef}
                        closeThePositionSellRef={closeThePositionSellRef}
                        adjustMarginRef={adjustMarginRef}
                        limitOrderChange={currentPositionList}
                    />
                    <View className="px-4">
                        <TopTabs
                            tabs={tabs}
                            topTabsText="text-[14px]"
                            shouldAnimate={true}
                            lazyLoad={true}
                            onChange={(index) => setCurrentTab(index)}
                        >
                            <MemoizedMyPosition
                                stopProfitRef={stopProfitRef}
                                closeThePositionRef={closeThePositionRef}
                                adjustMarginRef={adjustMarginRef}
                                shareDialogRef={shareDialogRef}
                            />
                            <MemoizedCurrentCommission
                                loadingMoreState={setLoadingMore}
                                currentCommissionList={currentCommissionList}
                                cancleOrderOnChange={currentPositionList}
                            />
                            <MemoizedContractHoldingHistory
                                ref={ContractHoldingHistoryLoadmore}
                                loadingMoreState={setLoadingMore}
                                shareDialogRef={shareDialogRef}
                            />
                            <MemoizedHistoryTrade
                                ref={HistoryTradeLoadmore}
                                loadingMoreState={setLoadingMore}
                            />
                            <MemoizedContractMoneyRate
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
                handleRefresh()
            }}
            ListFooterComponent={
                loadingMore ? <ActivityIndicator size="small" color="#999" /> : null
            }
        />
    )
}
