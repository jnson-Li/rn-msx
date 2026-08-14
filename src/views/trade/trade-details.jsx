import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import BackIcon from '@/assets/icon/BackIcon'
import Icon from '@/components/Icon'
import { HStack, VStack } from '@/components/ui'
import TradePageSymbolHeader from '@/features/trade/shared/components/TradePageSymbolHeader'
import { useTradeMarketRealtime } from '@/features/trade/shared/context/TradeRealtimeContext'
import { useContractWsVersion } from '@/features/trade/shared/hooks/useContractWsVersion'
import { useSyncTradeRealtimeTarget } from '@/features/trade/shared/hooks/useSyncTradeRealtimeTarget'
import { queryContractDetail } from '@/api/contract'
import { queryStockExtInfo, queryUsStocksDetail } from '@/api/us-trade'
import { KLinePage } from '@/views/KLine'
import OverviewTab from '@/views/stonks100-details-v2/components/OverviewTab'
import NewsTab from '@/views/stonks100-details-v2/components/NewsTab'
import FinanceTab from '@/views/stonks100-details-v2/components/FinanceTab'
import TradeContractOverviewTab from '@/views/trade/components/TradeContractOverviewTab'
import TradeQuoteStatsPanel from '@/views/trade/components/TradeQuoteStatsPanel'
import appNavigation from '@/navigation/navigation'
import { normalizeRwaChartSymbol } from '@/utils/rwaSpotChartNav'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { getDetailPageColors } from '@/theme/detailTheme'

const EDGE_BACK_GESTURE_WIDTH = 28

const CHART_TABS = {
    QUOTE: 'quote',
    OVERVIEW: 'overview',
    NEWS: 'news',
    FINANCE: 'finance',
    REPORT: 'report',
}

const FULL_TAB_LIST = [
    { key: CHART_TABS.QUOTE, labelKey: 'stonks_chart_tab_quote' },
    { key: CHART_TABS.OVERVIEW, labelKey: 'stonks_chart_tab_overview' },
    { key: CHART_TABS.NEWS, labelKey: 'stonks_chart_tab_news' },
    { key: CHART_TABS.FINANCE, labelKey: 'stonks_chart_tab_finance' },
    { key: CHART_TABS.REPORT, labelKey: 'stonks_chart_tab_report' },
]

const CONTRACT_TAB_LIST = [
    { key: CHART_TABS.QUOTE, labelKey: 'stonks_chart_tab_quote' },
    // { key: CHART_TABS.OVERVIEW, labelKey: 'stonks_chart_tab_overview' },
]

const normalizeModeSymbol = (mode, value) => {
    if (mode === 'spot' || mode === 'rwaContract') {
        return normalizeRwaChartSymbol(value)
    }
    if (mode === 'cryptoSpot') {
        return String(value || '')
            .replace(/(?:USDT|USDC)$/i, '')
            .replace(/\.M$/i, '')
    }
    return String(value || '')
}

const resolveModeFromSelection = (selectionMode, fallbackMode) => {
    if (selectionMode === 'spot') return 'spot'
    if (selectionMode === 'rwaContract') return 'rwaContract'
    if (selectionMode === 'cryptoSpot') return 'cryptoSpot'
    if (selectionMode === 'cryptoContract') return 'cryptoContract'
    return fallbackMode
}

const resolveContractType = (mode) => (mode === 'cryptoContract' ? 3 : 1)

const getTabsForMode = (mode) => (mode === 'cryptoContract' ? CONTRACT_TAB_LIST : FULL_TAB_LIST)

const hasValue = (value) => value !== undefined && value !== null && value !== ''

const isContractTypeMatchMode = (detail, mode) => {
    if (!detail?.type) return false
    return Number(detail.type) === resolveContractType(mode)
}

const isSameSymbol = (left, right) => String(left || '') === String(right || '')

const normalizeDetailResponse = (detail, symbol) => {
    if (!detail) return detail

    const extInfo = detail.ext_info && typeof detail.ext_info === 'object' ? detail.ext_info : null
    if (!extInfo) {
        return symbol ? { ...detail, symbol } : detail
    }

    return {
        ...detail,
        symbol: symbol ?? detail.symbol,
        open: hasValue(detail.open) ? detail.open : extInfo.open_price,
        open_price: hasValue(detail.open_price) ? detail.open_price : extInfo.open_price,
        preclose: hasValue(detail.preclose) ? detail.preclose : extInfo.prev_close_price,
        preClose: hasValue(detail.preClose) ? detail.preClose : extInfo.prev_close_price,
        high: hasValue(detail.high) ? detail.high : extInfo.high_price,
        low: hasValue(detail.low) ? detail.low : extInfo.low_price,
        volume: hasValue(detail.volume) ? detail.volume : extInfo.volume,
        turnover: hasValue(detail.turnover) ? detail.turnover : extInfo.turnover,
        turnover_rate: hasValue(detail.turnover_rate)
            ? detail.turnover_rate
            : extInfo.turnover_rate,
        avg_price: hasValue(detail.avg_price) ? detail.avg_price : extInfo.avg_price,
        amplitude: hasValue(detail.amplitude) ? detail.amplitude : extInfo.amplitude,
        bid_ratio: hasValue(detail.bid_ratio) ? detail.bid_ratio : extInfo.bid_ask_ratio,
        volume_ratio: hasValue(detail.volume_ratio) ? detail.volume_ratio : extInfo.volume_ratio,
        week52_high: hasValue(detail.week52_high)
            ? detail.week52_high
            : extInfo.highest52weeks_price,
        week52_low: hasValue(detail.week52_low) ? detail.week52_low : extInfo.lowest52weeks_price,
        all_time_high: hasValue(detail.all_time_high)
            ? detail.all_time_high
            : extInfo.highest_history_price,
        all_time_low: hasValue(detail.all_time_low)
            ? detail.all_time_low
            : extInfo.lowest_history_price,
        pe: hasValue(detail.pe) ? detail.pe : extInfo.pe_ratio,
        pe_static: hasValue(detail.pe_static) ? detail.pe_static : extInfo.pe_ratio,
        pe_ttm: hasValue(detail.pe_ttm) ? detail.pe_ttm : extInfo.pe_ttm_ratio,
        pb_ratio: hasValue(detail.pb_ratio) ? detail.pb_ratio : extInfo.pb_ratio,
        beta: hasValue(detail.beta) ? detail.beta : extInfo.beta,
        marketcap: hasValue(detail.marketcap) ? detail.marketcap : extInfo.total_market_val,
        market_cap: hasValue(detail.market_cap) ? detail.market_cap : extInfo.total_market_val,
        share: hasValue(detail.share) ? detail.share : extInfo.issued_shares,
        total_shares: hasValue(detail.total_shares) ? detail.total_shares : extInfo.issued_shares,
        float_market_cap: hasValue(detail.float_market_cap)
            ? detail.float_market_cap
            : extInfo.circular_market_val,
        float_share: hasValue(detail.float_share) ? detail.float_share : extInfo.outstanding_shares,
        float_shares: hasValue(detail.float_shares)
            ? detail.float_shares
            : extInfo.outstanding_shares,
        dividend_ttm: hasValue(detail.dividend_ttm) ? detail.dividend_ttm : extInfo.dividend_ttm,
        dividend_yield_ttm: hasValue(detail.dividend_yield_ttm)
            ? detail.dividend_yield_ttm
            : extInfo.dividend_ratio_ttm,
    }
}

const CHART_HEIGHT_SCREEN_RATIO = 0.7

function QuoteTabPanel({
    activeMode,
    symbol,
    stockDetail,
    contractDetail,
    extInfo,
    market,
    detailLoading,
}) {
    const { t } = useTranslation()
    const { height: windowHeight } = useWindowDimensions()
    const precision =
        activeMode === 'spot'
            ? stockDetail?.pricePrecision
            : Number(contractDetail?.pricePrecision ?? 2)
    const { isV2: isContractV2 } = useContractWsVersion(symbol)
    const chartHeight = useMemo(
        () => Math.round(windowHeight * CHART_HEIGHT_SCREEN_RATIO),
        [windowHeight],
    )

    const quoteStatsPanel = (
        <TradeQuoteStatsPanel
            activeMode={activeMode}
            symbol={symbol}
            stockDetail={stockDetail}
            contractDetail={contractDetail}
            extInfo={extInfo}
            market={market}
            precision={precision}
            // HTTP 详情未完成前保持骨架，避免 WS/预览价先闪再按精度重绘
            httpQuoteReady={
                activeMode === 'spot'
                    ? !detailLoading && !!stockDetail
                    : !!contractDetail?.pricePrecision
            }
        />
    )

    const chartPanel = (
        <View style={[styles.chartContainer, { height: chartHeight, minHeight: chartHeight }]}>
            <KLinePage
                symbol={symbol}
                type={resolveContractType(activeMode)}
                isContract={activeMode !== 'spot'}
                contractWsV2={activeMode !== 'spot' && isContractV2}
                pricePrecision={contractDetail?.pricePrecision}
            />
            <View
                pointerEvents="auto"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={styles.edgeBackGestureArea}
            />
        </View>
    )

    return (
        <View style={styles.tabPanel}>
            <ScrollView
                style={styles.quoteScrollView}
                contentContainerStyle={styles.quoteScrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                {quoteStatsPanel}
                {chartPanel}
            </ScrollView>

            <AppButton
                style={styles.tradeButton}
                textStyle={styles.tradeButtonText}
                textClassName=""
                onPress={() => {
                    if (!symbol) return
                    appNavigation.navigateToBottomTab('ContractPage', {
                        mode: activeMode,
                        symbol,
                    })
                }}
                // contrast 会跟随主题反色（浅色=黑底白字/深色=白底黑字）；
                // 原来的 darkdeal 在浅色主题下是白底白字，等于按钮消失
                type="contrast"
            >
                {t('commonall_enterfield_btn_trade')}
            </AppButton>
        </View>
    )
}

function TradeDetailsContent({
    activeMode,
    symbol,
    spotPreview,
    contractPreview,
    onContractSymbolSelect,
}) {
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    const { market } = useTradeMarketRealtime()
    // 详情页跟随全局主题（原来这里强制深色，浅色模式下整页仍然是黑的）
    const theme = useSelector((state) => state.user.theme)
    const priceColorConfig = useSelector((state) => state.user.priceColorConfig)
    const colors = useMemo(
        () => getDetailPageColors(theme, priceColorConfig),
        [theme, priceColorConfig],
    )
    const isDarkTheme = theme !== 'light'
    const [activeTab, setActiveTab] = useState(CHART_TABS.QUOTE)
    const [stockDetail, setStockDetail] = useState(() => spotPreview ?? null)
    const [contractDetail, setContractDetail] = useState(() =>
        isContractTypeMatchMode(contractPreview, activeMode) ? contractPreview : null,
    )
    const [detailLoading, setDetailLoading] = useState(false)
    const [extInfo, setExtInfo] = useState(null)
    const [extLoading, setExtLoading] = useState(false)
    const lastContractRequestRef = useRef(0)

    const isCryptoContractMode = activeMode === 'cryptoContract'
    const tabs = useMemo(() => getTabsForMode(activeMode), [activeMode])

    useEffect(() => {
        if (tabs.some((tab) => tab.key === activeTab)) return
        setActiveTab(CHART_TABS.QUOTE)
    }, [activeTab, tabs])

    useEffect(() => {
        if (activeMode !== 'spot' || !symbol) {
            setStockDetail(null)
            setDetailLoading(false)
            return
        }

        let cancelled = false
        setDetailLoading(true)

        const canUsePreview = isSameSymbol(spotPreview?.symbol, symbol)
        if (canUsePreview) {
            setStockDetail(spotPreview)
        } else {
            setStockDetail((prev) => (isSameSymbol(prev?.symbol, symbol) ? prev : { symbol }))
        }

        queryUsStocksDetail(symbol, { lang: i18n.language })
            .then((res) => {
                if (cancelled || res?.extra?.code !== 0) return
                const normalizedDetail = normalizeDetailResponse(res.data, symbol)
                setStockDetail((prev) => ({
                    ...(isSameSymbol(prev?.symbol, symbol) ? prev : {}),
                    ...normalizedDetail,
                    symbol,
                }))
            })
            .catch((error) => {
                if (!cancelled) {
                    console.warn('[TradeDetails] fetchStockDetail error:', error)
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setDetailLoading(false)
                }
            })

        return () => {
            cancelled = true
        }
    }, [activeMode, i18n.language, spotPreview, symbol])

    useEffect(() => {
        if (activeMode === 'spot' || !symbol) {
            setContractDetail(null)
            return
        }

        const requestId = ++lastContractRequestRef.current
        let cancelled = false

        // Seed preview data first so the header does not flash empty on entry.
        if (
            isSameSymbol(contractPreview?.symbol, symbol) &&
            isContractTypeMatchMode(contractPreview, activeMode)
        ) {
            setContractDetail(normalizeDetailResponse(contractPreview, symbol))
        } else {
            setContractDetail(null)
        }

        queryContractDetail(symbol, { lang: i18n.language })
            .then((res) => {
                if (cancelled || requestId !== lastContractRequestRef.current) return
                if (res?.extra?.code !== 0 || !res?.data) return
                const normalizedDetail = normalizeDetailResponse(res.data, symbol)
                setContractDetail(normalizedDetail)
            })
            .catch((error) => {
                if (!cancelled && requestId === lastContractRequestRef.current) {
                    console.warn('[TradeDetails] fetchContractDetail error:', error)
                }
            })

        return () => {
            cancelled = true
        }
    }, [activeMode, contractPreview, i18n.language, symbol])

    useEffect(() => {
        if (isCryptoContractMode || !symbol) {
            setExtInfo(null)
            setExtLoading(false)
            return
        }

        let cancelled = false
        setExtLoading(true)
        setExtInfo(null)

        queryStockExtInfo({ symbol })
            .then((res) => {
                if (cancelled) return
                if (res?.extra?.code === 0 || res?.code === 0) {
                    setExtInfo(res?.data ?? null)
                }
            })
            .catch((error) => {
                if (!cancelled) {
                    console.warn('[TradeDetails] fetchExtInfo error:', error)
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setExtLoading(false)
                }
            })

        return () => {
            cancelled = true
        }
    }, [i18n.language, isCryptoContractMode, symbol])

    const renderActiveTabPanel = () => {
        const detailSummary = stockDetail ?? contractDetail ?? (symbol ? { symbol } : null)

        if (activeTab === CHART_TABS.QUOTE) {
            return (
                <QuoteTabPanel
                    activeMode={activeMode}
                    symbol={symbol}
                    stockDetail={stockDetail}
                    contractDetail={contractDetail}
                    extInfo={extInfo}
                    market={market}
                    detailLoading={detailLoading}
                />
            )
        }

        if (activeTab === CHART_TABS.OVERVIEW) {
            if (isCryptoContractMode) {
                return (
                    <TradeContractOverviewTab
                        symbol={symbol}
                        activeMode={activeMode}
                        contractDetail={contractDetail}
                        extInfo={extInfo}
                        market={market}
                    />
                )
            }

            return (
                <View style={styles.tabPanel}>
                    <OverviewTab
                        symbol={symbol}
                        currentUS={detailSummary}
                        extInfo={extInfo}
                        loading={detailLoading}
                        extLoading={extLoading}
                        tradeTargetMode={activeMode}
                    />
                </View>
            )
        }

        if (activeTab === CHART_TABS.NEWS) {
            return (
                <View style={styles.tabPanel}>
                    <NewsTab currentUS={detailSummary} tradeTargetMode={activeMode} />
                </View>
            )
        }

        if (activeTab === CHART_TABS.FINANCE) {
            return (
                <View style={styles.tabPanel}>
                    <FinanceTab extInfo={extInfo} loading={extLoading} />
                </View>
            )
        }

        return (
            <View style={styles.tabPanel}>
                <View
                    style={styles.emptyStateWrap}
                    className="flex-col items-center justify-center"
                >
                    <NoDataIcon size={96} fill={colors.subtleWeakText} />
                    <AppText
                        className="text-[12px] font-[400] text-center mt-[20px]"
                        style={[styles.emptyText, { color: colors.subtleText }]}
                        fontFamily="regular"
                    >
                        {t('common_no_related_data')}
                    </AppText>
                </View>
            </View>
        )
    }

    return (
        <SafeAreaView
            edges={['top', 'bottom']}
            className="flex-1"
            style={[styles.safeArea, { backgroundColor: colors.background }]}
        >
            <StatusBar style={isDarkTheme ? 'light' : 'dark'} translucent={true} />

            <HStack className="items-center w-full" style={styles.headerRow}>
                <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Icon size={18} className="text-[--color-text]" icon="&#xe6e1;" />
                </Pressable>
                <View style={styles.headerContent}>
                    <TradePageSymbolHeader
                        activeMode={activeMode}
                        symbol={symbol}
                        spotDetail={stockDetail}
                        contractDetailOverride={contractDetail}
                        onContractSymbolSelect={onContractSymbolSelect}
                        forceContractDialogDark={isDarkTheme}
                        showChartButton={false}
                        showPriceBlock={false}
                        showSymbolIcon
                        compact
                    />
                </View>
            </HStack>

            <View
                style={[
                    styles.tabBarWrap,
                    {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: colors.borderLine,
                    },
                ]}
            >
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.tabRow}
                >
                    {tabs.map((tab, index) => (
                        <Pressable
                            key={tab.key}
                            onPress={() => setActiveTab(tab.key)}
                            style={[
                                styles.tabItem,
                                index < tabs.length - 1 && styles.tabItemSpacing,
                            ]}
                        >
                            <AppText
                                style={[
                                    styles.tabText,
                                    {
                                        color:
                                            activeTab === tab.key ? colors.text : colors.subtleText,
                                    },
                                ]}
                                fontFamily="medium"
                            >
                                {t(tab.labelKey)}
                            </AppText>
                            {activeTab === tab.key ? (
                                <View
                                    style={[styles.tabActiveDash, { backgroundColor: colors.text }]}
                                />
                            ) : null}
                        </Pressable>
                    ))}
                </ScrollView>
            </View>

            {renderActiveTabPanel()}
        </SafeAreaView>
    )
}

export default function TradeDetailsPage({ route }) {
    const [activeMode, setActiveMode] = useState(route?.params?.mode || 'spot')
    const [symbol, setSymbol] = useState(
        normalizeModeSymbol(route?.params?.mode || 'spot', route?.params?.symbol),
    )
    const [spotPreview, setSpotPreview] = useState(route?.params?.spotDetail ?? null)
    const [contractPreview, setContractPreview] = useState(route?.params?.contractInfo ?? null)
    const contractPositions = useSelector(
        (state) => state.tradeContract.accountState.positions || [],
    )
    const marklistKey = useMemo(
        () =>
            activeMode === 'spot'
                ? ''
                : Array.from(
                      new Set(contractPositions.map((item) => item?.symbol).filter(Boolean)),
                  ).join(','),
        [activeMode, contractPositions],
    )
    const marklist = useMemo(() => (marklistKey ? marklistKey.split(',') : []), [marklistKey])

    useSyncTradeRealtimeTarget({ mode: activeMode, symbol, marklist })

    const handleContractSymbolSelect = useCallback(
        (nextSymbol, selection) => {
            if (!nextSymbol) return

            const nextMode = resolveModeFromSelection(selection?.selectionMode, activeMode)
            const normalizedSymbol = normalizeModeSymbol(nextMode, nextSymbol)

            // Keep symbol switching local to the detail page so the trade form is untouched.
            setActiveMode(nextMode)
            setSymbol(normalizedSymbol)

            if (nextMode === 'spot') {
                setSpotPreview(selection?.item ?? null)
                setContractPreview(null)
                return
            }

            setSpotPreview(null)
            setContractPreview(
                selection?.item ? { ...selection.item, symbol: normalizedSymbol } : null,
            )
        },
        [activeMode],
    )

    return (
        <TradeDetailsContent
            activeMode={activeMode}
            symbol={symbol}
            spotPreview={spotPreview}
            contractPreview={contractPreview}
            onContractSymbolSelect={handleContractSymbolSelect}
        />
    )
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
    },
    headerRow: {
        paddingHorizontal: proportionalScale(16),
    },
    backButton: {
        width: proportionalScale(22),
        height: proportionalScale(28),
        // alignItems: 'flex-start',
        justifyContent: 'center',
        marginRight: proportionalScale(8),
        // backgroundColor: 'red',
    },
    headerContent: {
        flex: 1,
    },
    tabBarWrap: {
        marginBottom: proportionalVerticalScale(12),
    },
    tabRow: {
        paddingHorizontal: proportionalScale(16),
        alignItems: 'center',
    },
    tabItem: {
        position: 'relative',
        paddingTop: proportionalVerticalScale(12),
        paddingBottom: proportionalVerticalScale(12),
        alignItems: 'center',
    },
    tabItemSpacing: {
        marginRight: proportionalScale(24),
    },
    tabText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        fontWeight: '500',
    },
    tabActiveDash: {
        position: 'absolute',
        bottom: 0,
        width: proportionalScale(16),
        height: proportionalVerticalScale(2),
    },
    tabPanel: {
        flex: 1,
    },
    quoteScrollView: {
        flex: 1,
    },
    quoteScrollContent: {
        paddingBottom: proportionalVerticalScale(12),
    },
    chartContainer: {
        overflow: 'hidden',
    },
    edgeBackGestureArea: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        width: EDGE_BACK_GESTURE_WIDTH,
        zIndex: 10,
        elevation: 10,
        backgroundColor: 'transparent',
    },
    tradeButton: {
        height: proportionalVerticalScale(44),
        marginHorizontal: proportionalVerticalScale(16),
        marginVertical: proportionalVerticalScale(16),
        borderRadius: proportionalVerticalScale(22),
    },
    tradeButtonText: {
        fontSize: proportionalFontScale(16),
        fontWeight: '500',
    },
    emptyStateWrap: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyText: {
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalFontScale(19),
    },
})
