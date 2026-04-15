import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react'
import { View, ActivityIndicator, Platform, ScrollView } from 'react-native'
// import { ScrollView } from 'react-native-gesture-handler'
import TopTabsNeo from '@/components/TopTabsNeo'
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
import { truncateDecimals } from '@/utils/utils.js'
import { verticalScale } from '@/utils/size-matters'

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
    orderCurrencyDialogRef,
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
    const isLoggedIn = useSelector((state) => state.user.isLoggedIn)
    const [badge0Count, setBadge0Count] = useState(0) // 我的持仓
    const [badge1Count, setBadge1Count] = useState(0) // 当前持仓
    const [currentMyPosition, setCurrentMyPosition] = useState({}) // 当前持仓
    const [currentCommissionList, setCurrentCommissionList] = useState([]) // 当前委托列表

    const [isNearBottom, setIsNearBottom] = useState(false)

    const currentMyPositionRef = useRef({})
    const pnlTotalRef = useRef(null)

    const { t } = useTranslation()
    const isFocused = useIsFocused()

    // 数据来源
    useTradingData(currentMyPosition?.posList)

    const tabs = useMemo(
        () => [
            t('stonks_my_token') + ' (' + badge0Count + ')',
            t('ok_component_okline_trade_settings_show_order_line') + ' (' + badge1Count + ')',
            t('stonks_position_history'),
            t('stonks_trade_history'),
            t('stonks_funding_rate'),
        ],
        [t, badge0Count, badge1Count],
    )

    const myPositionList = useCallback(async () => {
        if (!isLoggedIn) {
            return Promise.resolve()
        }
        return getStockContractPositions({ page: 1, pageSize: 100 }).then((res) => {
            setBadge0Count(res.data?.posList.length || 0)
            const positionData = {
                AcctBalance: res?.data.AcctBalance,
                balance: res?.data.balance,
                pnlTotal: res?.data.pnlTotal,
                posList: res?.data.posList || [],
            }
            setCurrentMyPosition(positionData)
            // console.log('positionData', positionData);

            currentMyPositionRef.current = positionData // 更新当前持仓

            // 首次进入页面时，订阅方可能还没收到实时盈亏回调；接口返回后先推送一次基线余额
            const accountBalanceNum = Number(positionData?.AcctBalance)
            const safeAccountBalance = Number.isFinite(accountBalanceNum) ? accountBalanceNum : 0
            const pnlTotalNum = Number(positionData?.pnlTotal)
            const safePnlTotal = Number.isFinite(pnlTotalNum) ? pnlTotalNum : 0
            const hasPosition = (positionData?.posList?.length || 0) > 0

            pubSub.publish('balanceData', {
                accountBalance: truncateDecimals(safeAccountBalance, 2),
                availableBalance: truncateDecimals(
                    Math.max(0, safeAccountBalance + Math.min(safePnlTotal, 0)),
                    2,
                ),
                unrealizedPnL: hasPosition ? truncateDecimals(safePnlTotal, 2) : 0,
            })

            return res
        })
    }, [isLoggedIn])

    // 触底检测函数
    const handleScroll = useCallback((event) => {
        const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent

        // 计算距离底部的距离
        const paddingToBottom = 20 // 触发加载的阈值
        const isCloseToBottom =
            layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom

        setIsNearBottom(isCloseToBottom)
    }, [])

    const currentPositionList = useCallback(() => {
        if (!isLoggedIn) {
            return Promise.resolve()
        }
        return getStockContractLimitOrders({ page: 1, pageSize: 100 }).then((res) => {
            setBadge1Count(res.data?.length || 0)
            setCurrentCommissionList(res.data || [])
            return res
        })
    }, [isLoggedIn])

    useEffect(() => {
        // 离开合约页（底部切走或栈里 push 别的屏）后不再轮询，避免后台一直打接口
        if (!isFocused) {
            return
        }
        if (!isLoggedIn) {
            return
        }

        let pollFunction

        if (currentTab == 0) {
            pollFunction = myPositionList
            // pollFunction = () => { }
        } else if (currentTab == 1) {
            pollFunction = currentPositionList
        } else {
            return // 其他 tab 不轮询
        }

        // 立即执行一次
        pollFunction()

        const interval = setInterval(pollFunction, 4000)

        return () => clearInterval(interval)
    }, [currentTab, isFocused, isLoggedIn, myPositionList, currentPositionList])

    useEffect(() => {
        if (isFocused && isLoggedIn) {
            // 进来时获取下数据获取数据 不用刷新我的持仓  因为默认当前就处于我的持仓
            // myPositionList()
            currentPositionList()
        }
    }, [isFocused, isLoggedIn, currentPositionList])

    const cacleRealtimePnlAndBalance = useCallback((pnl) => {
        const position = currentMyPositionRef.current
        const accountBalanceNum = Number(position?.AcctBalance)
        const safeAccountBalance = Number.isFinite(accountBalanceNum) ? accountBalanceNum : 0
        const pnlNum = Number(pnl)
        const safePnl = Number.isFinite(pnlNum) ? pnlNum : 0
        const hasPosition = (position?.posList?.length || 0) > 0

        pnlTotalRef.current = {
            accountBalance: truncateDecimals(safeAccountBalance, 2),
            availableBalance: truncateDecimals(
                Math.max(0, safeAccountBalance + Math.min(safePnl, 0)),
                2,
            ),
            unrealizedPnL: hasPosition ? truncateDecimals(safePnl, 2) : 0,
        }
        pubSub.publish('balanceData', pnlTotalRef.current)
    }, [])

    const handleLoadMore = useCallback(() => {
        switch (currentTab) {
            // case 1:
            //     CurrentCommissionLoadmore.current?.loadMore?.();
            //     break;
            case 2:
                ContractHoldingHistoryLoadmore.current?.loadMore?.()
                break
            case 3:
                HistoryTradeLoadmore.current?.loadMore?.()
                break
            case 4:
                ContractMoneyRateLoadmore.current?.loadMore?.()
                break
        }
    }, [currentTab, loadingMore])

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
                paddingBottom: verticalScale(20),
            }}
            onScroll={handleScroll}
            scrollEventThrottle={16} // 控制滚动事件触发频率
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'on-drag' : 'none'}
            directionalLockEnabled={Platform.OS === 'ios'}
            nestedScrollEnabled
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
                orderCurrencyDialogRef={orderCurrencyDialogRef}
                limitOrderChange={currentPositionList}
                posListChange={myPositionList}
            />

            <View className="px-4">
                <TopTabsNeo
                    tabs={tabs}
                    topTabsText="text-[14px]"
                    keepMounted={true}
                    onChange={setCurrentTab}
                >
                    <MyPosition
                        stopProfitRef={stopProfitRef}
                        closeThePositionRef={closeThePositionRef}
                        adjustMarginRef={adjustMarginRef}
                        shareDialogRef={shareDialogRef}
                        positions={currentMyPosition?.posList || []}
                        cacleRealtimePnlAndBalance={cacleRealtimePnlAndBalance}
                        myPositionList={myPositionList}
                        stopProfitOnChange={currentPositionList}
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
                    <ContractMoneyRate
                        ref={ContractMoneyRateLoadmore}
                        loadingMoreState={setLoadingMore}
                    />
                </TopTabsNeo>
            </View>
            {loadingMore && currentTab !== 0 && currentTab !== 1 && (
                <View className="flex items-center justify-center py-4">
                    <ActivityIndicator size="small" color="#999" />
                </View>
            )}
        </ScrollView>
    )
}
