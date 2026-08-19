import React, { useCallback, useMemo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppText from '@/components/AppText'
import { toChartOrderBookLevels } from '@/features/trade/chart-market/aggregateOrderBookLevels'
import ChartLatestTrades from '@/features/trade/chart-market/ChartLatestTrades'
import ChartOrderBook from '@/features/trade/chart-market/ChartOrderBook'
import { useChartMarketLatestTrades } from '@/features/trade/chart-market/useChartMarketLatestTrades'
import {
    isChartMarketSpotSource,
    useChartMarketOrderBook,
} from '@/features/trade/chart-market/useChartMarketOrderBook'
import { getOrderBookAmountUnit } from '@/features/trade/contract/utils/quantityUnit'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const scaleUp = (n) => proportionalScale(n)
const scaleUpV = (n) => proportionalVerticalScale(n)
const scaleUpFont = (n) => proportionalFontScale(n)

const SUB_TABS = {
    ORDERBOOK: 'orderbook',
    TRADES: 'trades',
}

/**
 * K 线行情页底部「订单簿 | 最新成交」面板。
 * source 为 rwa / cryptoSpot / rwaContract / cryptoContract 时接实盘订单簿与最新成交。
 */
function ChartMarketPanel({
    symbol,
    baseUnit,
    quoteUnit = 'USDT',
    pricePrecision = 2,
    source,
    contractType,
}) {
    const { t } = useTranslation()
    const [activeSubTab, setActiveSubTab] = useState(SUB_TABS.ORDERBOOK)

    const liveOrderBook = useChartMarketOrderBook({
        source,
        symbol,
        contractType,
    })
    const trades = useChartMarketLatestTrades({
        source,
        symbol,
    })

    const steps = liveOrderBook.steps ?? []
    const rawAsks = liveOrderBook.asks ?? []
    const rawBids = liveOrderBook.bids ?? []
    const selectedStep = liveOrderBook.selectedStep ?? steps[0] ?? null
    const isV2 = Boolean(liveOrderBook.isV2)
    const isSpot = isChartMarketSpotSource(source)
    // 现货 v2：全精度增量，展示层按 step 聚合。
    // 现货 v1：假盘快照/WS 已按 step 聚合。
    // 合约 v2：useMergedContractOrderBook 内已按 step 聚合，这里只排序。
    // 合约 v1：co 快照/WS 已按 step 聚合。
    const shouldClientAggregate = isSpot && isV2

    const { asks, bids } = useMemo(
        () =>
            toChartOrderBookLevels({
                asks: rawAsks,
                bids: rawBids,
                selectedStep,
                serverAggregated: !shouldClientAggregate,
            }),
        [rawAsks, rawBids, selectedStep, shouldClientAggregate],
    )

    const resolvedBaseUnit = useMemo(
        () => getOrderBookAmountUnit(source, baseUnit || symbol),
        [baseUnit, source, symbol],
    )

    const handleSelectStep = useCallback(
        (step) => {
            liveOrderBook.setSelectedStep(step)
        },
        [liveOrderBook.setSelectedStep],
    )

    const tabList = useMemo(
        () => [
            { key: SUB_TABS.ORDERBOOK, label: t('stonks_chart_subtab_orderbook') },
            { key: SUB_TABS.TRADES, label: t('stonks_chart_subtab_latest_trades') },
        ],
        [t],
    )

    return (
        <View style={styles.container}>
            <View
                style={styles.tabBar}
                className="border-[--color-border-header]"
            >
                {tabList.map((tab) => {
                    const active = activeSubTab === tab.key
                    return (
                        <Pressable
                            key={tab.key}
                            onPress={() => setActiveSubTab(tab.key)}
                            style={styles.tabItem}
                            hitSlop={6}
                        >
                            <AppText
                                className={
                                    active
                                        ? 'text-[--color-text]'
                                        : 'text-[--color-text-subtle-weak]'
                                }
                                fontFamily="medium"
                                style={styles.tabText}
                            >
                                {tab.label}
                            </AppText>
                        </Pressable>
                    )
                })}
            </View>

            {activeSubTab === SUB_TABS.ORDERBOOK ? (
                <ChartOrderBook
                    asks={asks}
                    bids={bids}
                    baseUnit={resolvedBaseUnit}
                    steps={steps}
                    selectedStep={selectedStep}
                    onSelectStep={handleSelectStep}
                    pricePrecision={pricePrecision}
                />
            ) : (
                <ChartLatestTrades
                    trades={trades}
                    quoteUnit={quoteUnit}
                    baseUnit={resolvedBaseUnit}
                    pricePrecision={pricePrecision}
                />
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
    },
    tabBar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleUp(24),
        paddingHorizontal: scaleUp(20),
        height: scaleUpV(36),
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    tabItem: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    tabText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
})

export default ChartMarketPanel
