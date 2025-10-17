import React, { useRef, useState, useEffect, useCallback, useMemo, use } from 'react'
import { View, ScrollView, ActivityIndicator } from 'react-native'
import TopTabs from '@/components/Toptabs'
import MyPosition from '@/views/contract/components/MyPosition'
import CurrentCommission from '@/views/contract/components/CurrentCommission'
import HistoryTrade from '@/views/contract/components/HistoryTrade'
import ContractMoneyRate from '@/views/contract/components/ContractMoneyRate'
import ContractHoldingHistory from '@/views/contract/components/ContractHoldingHistory'
import ContractHeader from '@/views/contract/components/ContractHeader'
import ContractTrading from '@/views/contract/components/ContractTrading'
import { getStockContractLimitOrders, getStockContractPositions } from '@/api/contract'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useIsFocused } from '@react-navigation/native'
import { useTradingData } from '@/hooks/useTradingData'
import { pubSub } from '@/views/contract/utils/pubsub'

const MemoizedContractHeader = React.memo(ContractHeader)
const MemoizedContractTrading = React.memo(ContractTrading)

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
    const [currentMyPosition, setCurrentMyPosition] = useState({}) // 当前持仓
    const [currentCommissionList, setCurrentCommissionList] = useState([]) // 当前委托列表

    const [isNearBottom, setIsNearBottom] = useState(false)
    const pnlTotal = useRef(0)

    const { t } = useTranslation()
    const isFocused = useIsFocused()

    const tabs = useMemo(
        () => [
            t('stonks_my_token'), // + ' (' + badge0Count + ')',
            t('ok_component_okline_trade_settings_show_order_line'), // + ' (' + badge1Count + ')',
            t('stonks_position_history'),
            t('stonks_trade_history'),
            t('stonks_funding_rate'),
        ],
        [t, badge0Count, badge1Count],
    )

    const myPositionList = useCallback(() => {
        return getStockContractPositions({ page: 1, pageSize: 100 })
            .then((res) => {
                pnlTotal.current = res.data?.pnlTotal
                setBadge0Count(res.data?.posList.length || 0)
                setCurrentMyPosition({
                    AcctBalance: res?.data.AcctBalance,
                    balance: res?.data.balance, //余额
                    pnlTotal: res?.data.pnlTotal, //总盈亏
                    posList: res?.data.posList,
                })
                // pubSub.publish('ContractPreviewAssetsData', {
                //     type: 'myPosition',
                //     data: res.data || [],
                // })
                return res
            })
    }, [])


    // 触底检测函数
    const handleScroll = useCallback((event) => {
        const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent

        // 计算距离底部的距离
        const paddingToBottom = 20 // 触发加载的阈值
        const isCloseToBottom =
            layoutMeasurement.height + contentOffset.y >=
            contentSize.height - paddingToBottom

        setIsNearBottom(isCloseToBottom)
    }, [])

    const currentPositionList = useCallback(() => {

        return getStockContractLimitOrders({ page: 1, pageSize: 100 })
            .then((res) => {
                setBadge1Count(res.data?.length || 0)
                setCurrentCommissionList(res.data || [])
                return res
            })
    }, [])

    useEffect(() => {
        let pollFunction;

        if (currentTab == 0) {
            // pollFunction = myPositionList;
            pollFunction = () => { }
        } else if (currentTab == 1) {
            pollFunction = currentPositionList;
        } else {
            return; // 其他 tab 不轮询
        }

        // 立即执行一次
        pollFunction();

        const interval = setInterval(pollFunction, 4000);

        return () => clearInterval(interval);
    }, [currentTab]);

    // 数据来源
    // useTradingData(currentMyPosition?.posList)

    const cacleRealtimePnlAndBalance = useCallback((pnl) => {

        pubSub.publish('balanceData', {
            //未实现盈亏
            unpnl: pnl,
            balance: pnl > 0 ? currentMyPosition?.AcctBalance : currentMyPosition?.balance - pnl
        })

    }, [])


    const handleLoadMore = useCallback(() => {
        switch (currentTab) {
            // case 1:
            //     CurrentCommissionLoadmore.current?.loadMore?.();
            //     break;
            case 2:
                ContractHoldingHistoryLoadmore.current?.loadMore?.();
                break;
            case 3:
                HistoryTradeLoadmore.current?.loadMore?.();
                break;
            case 4:
                ContractMoneyRateLoadmore.current?.loadMore?.();
                break;
        }
    }, [currentTab, loadingMore]);

    // 触底时触发加载更多
    useEffect(() => {
        if (isNearBottom && !loadingMore && currentTab !== 0 && currentTab !== 1) {
            handleLoadMore()
        }
    }, [isNearBottom, loadingMore, currentTab, handleLoadMore])

    return (
        <ScrollView
            contentContainerStyle={{
                flexGrow: 1,
                paddingBottom: 20,
            }}
            onScroll={handleScroll}
            scrollEventThrottle={16} // 控制滚动事件触发频率
            showsVerticalScrollIndicator={false}
        >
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
                pnlTotal={pnlTotal}
            />

            <View className="px-4">
                <TopTabs
                    tabs={tabs}
                    topTabsText="text-[14px]"
                    shouldAnimate={true}
                    lazyLoad={true}
                    onChange={setCurrentTab}
                >
                    <MyPosition
                        stopProfitRef={stopProfitRef}
                        closeThePositionRef={closeThePositionRef}
                        adjustMarginRef={adjustMarginRef}
                        shareDialogRef={shareDialogRef}
                    // positions={currentMyPosition?.posList || []}
                    // cacleRealtimePnlAndBalance={cacleRealtimePnlAndBalance}
                    />
                    <CurrentCommission
                        loadingMoreState={setLoadingMore}
                        currentCommissionList={currentCommissionList}
                        cancleOrderOnChange={currentPositionList}
                    />
                    <ContractHoldingHistory
                        ref={ContractHoldingHistoryLoadmore}
                        loadingMoreState={setLoadingMore}
                        shareDialogRef={shareDialogRef}
                    />
                    <HistoryTrade ref={HistoryTradeLoadmore} loadingMoreState={setLoadingMore} />
                    <ContractMoneyRate ref={ContractMoneyRateLoadmore} loadingMoreState={setLoadingMore} />
                </TopTabs>
            </View>
            {loadingMore && currentTab !== 0 && currentTab !== 1 && (
                <View className="flex items-center justify-center py-4">
                    <ActivityIndicator size="small" color="#999" />
                </View>
            )}
        </ScrollView>
    )
}
