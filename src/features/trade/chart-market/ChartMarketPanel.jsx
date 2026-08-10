import React, { memo, useCallback, useMemo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppText from '@/components/AppText'
import ChartLatestTrades from '@/features/trade/chart-market/ChartLatestTrades'
import ChartOrderBook from '@/features/trade/chart-market/ChartOrderBook'
import {
    USE_CHART_MARKET_MOCK,
    getChartMarketMock,
} from '@/features/trade/chart-market/mock/chartMarketMock'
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
 * 首期默认走 mock（USE_CHART_MARKET_MOCK）；真实 REST/WS 接入点见 mock/chartMarketMock.js。
 */
function ChartMarketPanel({
    symbol,
    baseUnit,
    quoteUnit = 'USDT',
    pricePrecision = 2,
    basePrice,
}) {
    const { t } = useTranslation()
    const [activeSubTab, setActiveSubTab] = useState(SUB_TABS.ORDERBOOK)
    const [selectedStep, setSelectedStep] = useState(null)

    const mock = useMemo(() => {
        if (!USE_CHART_MARKET_MOCK) return null
        return getChartMarketMock({ symbol, basePrice })
    }, [symbol, basePrice])

    const steps = mock?.steps ?? []
    const asks = mock?.asks ?? []
    const bids = mock?.bids ?? []
    const trades = mock?.trades ?? []
    const activeStep = selectedStep ?? mock?.selectedStep ?? steps[0] ?? null

    const resolvedBaseUnit = useMemo(() => {
        if (baseUnit) return String(baseUnit).replace(/USDT$/i, '')
        const raw = String(symbol || '').trim()
        if (!raw) return ''
        // 合约/现货交易对常带 USDT 后缀；RWA 保留 .M 展示
        return raw.replace(/USDT$/i, '')
    }, [baseUnit, symbol])

    const handleSelectStep = useCallback((step) => {
        setSelectedStep(step)
    }, [])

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
                    selectedStep={activeStep}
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

export default memo(ChartMarketPanel)
