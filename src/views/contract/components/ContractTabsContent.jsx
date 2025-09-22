import React, { useRef, useState, useMemo } from 'react'
import { View, ScrollView, useWindowDimensions, StyleSheet } from 'react-native'
import TopTabs from '@/components/Toptabs'
import MyPosition from '@/views/contract/components/MyPosition'
import CurrentCommission from '@/views/contract/components/CurrentCommission'
import ContractHoldingHistory from '@/views/contract/components/ContractHoldingHistory'
import HistoryTrade from '@/views/contract/components/HistoryTrade'
import ContractMoneyRate from '@/views/contract/components/ContractMoneyRate'
import ContractHeader from '@/views/contract/components/ContractHeader'
import ContractTrading from '@/views/contract/components/ContractTrading'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useIsFocused } from '@react-navigation/native'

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
}) {
    const currentContract = useSelector((state) => state.contract.currentContract)
    const isFocused = useIsFocused()
    const { height: screenHeight } = useWindowDimensions()

    const { t } = useTranslation()

    const [headerHeight, setHeaderHeight] = useState(0)

    // 计算可滚动内容的高度
    const scrollableContentHeight = useMemo(() => {
        return screenHeight - headerHeight
    }, [screenHeight, headerHeight])

    // 常量配置
    const tabs = [
        t('stonks_my_token'),
        t('ok_component_okline_trade_settings_show_order_line'),
        t('stonks_position_history'),
        t('stonks_trade_history'),
        t('stonks_funding_rate'),
    ]

    return (
        <View style={{ flex: 1 }}>
            {/* 固定的头部 */}
            <View
                style={styles.fixedHeader}
                onLayout={(event) => {
                    const { height } = event.nativeEvent.layout
                    setHeaderHeight(height)
                }}
            >
                <View className="px-4 bg-[--color-bg]">
                    <ContractHeader
                        symbol={currentContract?.symbol}
                        previewContractAssetsRef={previewContractAssetsRef}
                        moneyRateRef={moneyRateRef}
                        switchMarginRef={switchMarginRef}
                        leverageRef={leverageRef}
                        onPressOpen={onPressOpen}
                        isFocused={isFocused}
                    />
                </View>
            </View>

            {/* 可滚动的内容区域 */}
            <ScrollView
                style={{ flex: 1 }}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    flexGrow: 1,
                    paddingBottom: 20,
                }}
            >
                <View>
                    <ContractTrading
                        stopProfitRef={stopProfitRef}
                        closeThePositionRef={closeThePositionRef}
                        closeThePositionBuyRef={closeThePositionBuyRef}
                        closeThePositionSellRef={closeThePositionSellRef}
                        adjustMarginRef={adjustMarginRef}
                    />
                </View>

                {/* Tab内容区域 - 占据剩余空间并可滚动 */}
                <View className="px-4" style={{ height: scrollableContentHeight - 120 }}>
                    <TopTabs
                        tabs={tabs}
                        topTabsText="text-[14px]"
                        shouldAnimate={true}
                        lazyLoad={true}
                    >
                        {/* 我的持仓 */}
                        <View
                            style={{
                                flex: 1,
                            }}
                        >
                            <MyPosition
                                stopProfitRef={stopProfitRef}
                                closeThePositionRef={closeThePositionRef}
                                adjustMarginRef={adjustMarginRef}
                                shareDialogRef={shareDialogRef}
                            />
                        </View>
                        {/* 当前委托 */}
                        <View style={{ flex: 1 }}>
                            <CurrentCommission />
                        </View>
                        {/* 持仓历史 */}
                        <View style={{ flex: 1 }}>
                            <ContractHoldingHistory shareDialogRef={shareDialogRef} />
                        </View>
                        {/* 历史成交 */}
                        <View style={{ flex: 1 }}>
                            <HistoryTrade />
                        </View>
                        {/* 资金费率 */}
                        <View style={{ flex: 1 }}>
                            <ContractMoneyRate />
                        </View>
                    </TopTabs>
                </View>
            </ScrollView>
        </View>
    )
}

const styles = StyleSheet.create({
    fixedHeader: {
        backgroundColor: 'transparent',
        zIndex: -1,
    },
    emptyState: {
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 40,
        minHeight: 300,
    },
})
