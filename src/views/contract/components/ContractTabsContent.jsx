import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react'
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
import { updateCurrentContractFields } from '@/store/slices/contractslices'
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
    // loadInitialData,
    props,
}) {
    const currentContract = useSelector((state) => state.contract.currentContract)
    const contractPublicInfo = useSelector((state) => state.contract.contractPublicInfo)
    const theme = useSelector((state) => state.user.theme)
    const dispatch = useDispatch()
    const isFocused = useIsFocused()

    const { t } = useTranslation()

    const [loadingMore, setLoadingMore] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [showEmpty, setShowEmpty] = useState(false)
    const [currentTab, setCurrentTab] = useState(0)

    const CurrentCommissionLoadmore = useRef(null)
    const ContractHoldingHistoryLoadmore = useRef(null)
    const HistoryTradeLoadmore = useRef(null)
    const ContractMoneyRateLoadmore = useRef(null)

    const marklist = useMemo(() => {
        return contractPublicInfo?.myPositions?.map((item) => item.symbol) || []
    }, [contractPublicInfo?.myPositions])

    const handleTradePress = () => {
        // console.log('交易按钮被点击')
    }

    // 常量配置
    const tabs = [
        t('stonks_my_token'),
        t('ok_component_okline_trade_settings_show_order_line'),
        t('stonks_position_history'),
        t('stonks_trade_history'),
        t('stonks_funding_rate'),
    ]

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
            case 0:
                // loadInitialData()
                break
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
                            symbol={currentContract?.symbol}
                            previewContractAssetsRef={previewContractAssetsRef}
                            moneyRateRef={moneyRateRef}
                            switchMarginRef={switchMarginRef}
                            leverageRef={leverageRef}
                            onPressOpen={onPressOpen}
                            isFocused={isFocused}
                            marklist={marklist}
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
                                marklist={marklist}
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
