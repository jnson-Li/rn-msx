import React, { useRef, useState, useEffect, useCallback } from 'react'
import { View, Text, FlatList, ActivityIndicator, Image } from 'react-native'
import TopTabs from '@/components/Toptabs'
import TabView from '@/components/TabView'
import MyPosition from '@/views/contract/components/MyPosition'
import CurrentCommission from '@/views/contract/components/CurrentCommission'
import HistoryTrade from '@/views/contract/components/HistoryTrade'
import ContractMoneyRate from '@/views/contract/components/ContractMoneyRate'
import ContractHoldingHistory from '@/views/contract/components/ContractHoldingHistory'
import ContractHeader from '@/views/contract/components/ContractHeader'
import ContractTrading from '@/views/contract/components/ContractTrading'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useIsFocused } from '@react-navigation/native'
import {
    updateCurrentContractFields,
    updataContractPublicInfo,
} from '@/store/slices/contractslices'
import { useTradingData } from '@/hooks/useTradingData'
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
    const currentContract = useSelector((state) => state.contract.currentContract)
    const contractPublicInfo = useSelector((state) => state.contract.contractPublicInfo)
    const resolution = useSelector((state) => state.contract.resolution || '15m')
    const [loadingMore, setLoadingMore] = useState(false)
    const theme = useSelector((state) => state.user.theme)
    const [refreshing, setRefreshing] = useState(false)
    const [showEmpty, setShowEmpty] = useState(false)
    const [currentTab, setCurrentTab] = useState(0)
    const CurrentCommissionLoadmore = useRef(null)
    const ContractHoldingHistoryLoadmore = useRef(null)
    const HistoryTradeLoadmore = useRef(null)
    const ContractMoneyRateLoadmore = useRef(null)
    const { t } = useTranslation()
    const dispatch = useDispatch()
    const isFocused = useIsFocused()
    // const { data: symbolData } = useTradingData(
    //     currentContract?.symbol,
    //     currentContract.type,
    //     resolution,
    //     (contractPublicInfo.myPositions || []).map((position) => position.symbol),
    // )
    const [markListPrice, setMarklistPrice] = useState({})
    const [newPosition, setNewPosition] = useState([])
    const tabs = [
        t('stonks_my_token'),
        t('ok_component_okline_trade_settings_show_order_line'),
        t('stonks_position_history'),
        t('stonks_trade_history'),
        t('stonks_funding_rate'),
    ]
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

    const handleRefresh = () => {
        switch (currentTab) {
            case 1:
                CurrentCommissionLoadmore.current
                    ?.refresh()
                    .then((onRefresh) => {
                        setRefreshing(true)
                        onRefresh()
                    })
                    .finally(() => setRefreshing(false))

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

    // useEffect(() => {
    //     const { mark_prices, change, change_prec, close } = symbolData || {}
    //     if (change && change_prec && close) {
    //         dispatch(
    //             updateCurrentContractFields({
    //                 price: close,
    //                 diffValue: change,
    //                 upDownsScope: change_prec,
    //             }),
    //         )
    //     }
    //     setMarklistPrice(mark_prices)
    //     setNewPosition(
    //         contractPublicInfo.myPositions.map((position) =>
    //             calculatePositionPnL(position, mark_prices),
    //         ),
    //     )
    // }, [symbolData])

    const calculatePositionPnL = useCallback(
        (position, markPrices) => {
            // 如果没有对应的标记价格，直接返回原数据
            if (!markPrices || !markPrices[position.symbol]) {
                return position
            }

            const newMarkPrice = parseFloat(markPrices[position.symbol])
            const avgPrice = parseFloat(position.avgPrice)
            const quantity = parseFloat(position.nowVolTotal)
            const usedMargin = parseFloat(position.useMargin)
            const isLong = position.longFlag === 1

            // 计算价格差
            const priceDiff = isLong ? newMarkPrice - avgPrice : avgPrice - newMarkPrice

            // 计算未实现盈亏
            const unrealizedPnL = priceDiff * quantity

            // 计算回报率
            const returnRate = usedMargin > 0 ? (unrealizedPnL / usedMargin) * 100 : 0

            return {
                ...position,
                markPrice: newMarkPrice.toString(),
                pnl: unrealizedPnL.toFixed(2),
                rateReturn: returnRate.toFixed(2),
            }
        },
        [markListPrice],
    )

    useEffect(() => {
        // console.log("newPosition========",newPosition);
        const updatalist = newPosition.map((item) => {
            return {
                symbol: item.symbol,
                markPrice: item.markPrice,
                pnl: item.pnl,
                rateReturn: item.rateReturn,
            }
        })
        dispatch(updataContractPublicInfo(updatalist))
    }, [newPosition])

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
                        <ContractHeader
                            previewContractAssetsRef={previewContractAssetsRef}
                            moneyRateRef={moneyRateRef}
                            switchMarginRef={switchMarginRef}
                            leverageRef={leverageRef}
                            onPressOpen={onPressOpen}
                            isFocused={isFocused}
                        />
                    </View>
                    <ContractTrading
                        stopProfitRef={stopProfitRef}
                        closeThePositionRef={closeThePositionRef}
                        closeThePositionBuyRef={closeThePositionBuyRef}
                        closeThePositionSellRef={closeThePositionSellRef}
                        adjustMarginRef={adjustMarginRef}
                    />
                    <View className="px-4">
                        <TopTabs
                            tabs={tabs}
                            topTabsText="text-[14px]"
                            shouldAnimate={true}
                            lazyLoad={true}
                            onChange={(index) => setCurrentTab(index)}
                        >
                            <MyPosition
                                stopProfitRef={stopProfitRef}
                                closeThePositionRef={closeThePositionRef}
                                adjustMarginRef={adjustMarginRef}
                                shareDialogRef={shareDialogRef}
                                handleDataEmpty={setShowEmpty}
                            />
                            <CurrentCommission
                                ref={CurrentCommissionLoadmore}
                                loadingMoreState={setLoadingMore}
                                handleDataEmpty={setShowEmpty}
                            />
                            <ContractHoldingHistory
                                ref={ContractHoldingHistoryLoadmore}
                                loadingMoreState={setLoadingMore}
                                shareDialogRef={shareDialogRef}
                                handleDataEmpty={setShowEmpty}
                            />
                            <HistoryTrade
                                ref={HistoryTradeLoadmore}
                                loadingMoreState={setLoadingMore}
                                handleDataEmpty={setShowEmpty}
                            />
                            <ContractMoneyRate
                                ref={ContractMoneyRateLoadmore}
                                loadingMoreState={setLoadingMore}
                                handleDataEmpty={setShowEmpty}
                            />
                        </TopTabs>
                        {showEmpty && (
                            <View className="flex-col items-center justify-center flex-1">
                                <Image
                                    source={theme == 'light' ? frameLightPic : frameDarkPic}
                                    style={{
                                        width: 200,
                                        height: 200,
                                    }}
                                    contentFit="contain"
                                />
                                <Text className="text-[16px] font-medium text-center text-[--color-text]">
                                    {t('colisting_list_text_nodata')}
                                </Text>
                            </View>
                        )}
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
