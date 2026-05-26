import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { vars } from 'nativewind'

import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import BackIcon from '@/assets/icon/BackIcon'
import Icon from '@/components/Icon'
import { HStack, VStack } from '@/components/ui'
import TradePageSymbolHeader from '@/features/trade/shared/components/TradePageSymbolHeader'
import { useTradeMarketRealtime } from '@/features/trade/shared/context/TradeRealtimeContext'
import { useSyncTradeRealtimeTarget } from '@/features/trade/shared/hooks/useSyncTradeRealtimeTarget'
import { getStockContractDetailBySymbol } from '@/api/contract'
import { queryStockExtInfo, queryUsStocksDetail } from '@/api/us-trade'
import { KLinePage } from '@/views/KLine'
import OverviewTab from '@/views/stonks100-details-v2/components/OverviewTab'
import NewsTab from '@/views/stonks100-details-v2/components/NewsTab'
import FinanceTab from '@/views/stonks100-details-v2/components/FinanceTab'
import TradeContractOverviewTab from '@/views/trade/components/TradeContractOverviewTab'
import appNavigation from '@/navigation/navigation'
import { normalizeRwaChartSymbol } from '@/utils/rwaSpotChartNav'
import { formatNumber, formatNumberWithCommasFixed2, truncateDecimals5 } from '@/utils/utils'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const FIXED_DARK_THEME = vars({
    '--bg-color': '#000000',
    '--color-text': '#ffffff',
    '--color-text-subtle': 'rgba(255, 255, 255, 0.5)',
    '--color-text-up': '#00C805',
    '--color-text-down': '#FF5000',
    '--color-border-line': 'rgba(255, 255, 255, 0.12)',
})

const FIXED_DARK_COLORS = {
    background: '#000000',
    text: '#ffffff',
    subtleText: 'rgba(255, 255, 255, 0.5)',
    upText: '#00C805',
    downText: '#FF5000',
    borderLine: 'rgba(255, 255, 255, 0.12)',
}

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
    { key: CHART_TABS.OVERVIEW, labelKey: 'stonks_chart_tab_overview' },
]

const hasValue = (value) => value !== undefined && value !== null && value !== ''

const normalizeModeSymbol = (mode, value) => {
    if (mode === 'spot' || mode === 'rwaContract') {
        return normalizeRwaChartSymbol(value)
    }
    return String(value || '')
}

const resolveModeFromSelection = (selectionMode, fallbackMode) => {
    if (selectionMode === 'spot') return 'spot'
    if (selectionMode === 'rwaContract') return 'rwaContract'
    if (selectionMode === 'cryptoContract' || selectionMode === 'cryptoSpot') {
        return 'cryptoContract'
    }
    return fallbackMode
}

const resolveContractType = (mode) => (mode === 'cryptoContract' ? 3 : 1)

const getTabsForMode = (mode) => (mode === 'cryptoContract' ? CONTRACT_TAB_LIST : FULL_TAB_LIST)

const pickFirstValue = (source, keys = []) => {
    for (const key of keys) {
        if (hasValue(source?.[key])) return source[key]
    }
    return undefined
}

const isContractTypeMatchMode = (detail, mode) => {
    if (!detail?.type) return false
    return Number(detail.type) === resolveContractType(mode)
}

const isSameSymbol = (left, right) => String(left || '') === String(right || '')

const getVolumeUnitLabel = (mode, symbol) => {
    if (!symbol) return '--'
    if (mode === 'spot') return `${symbol}.M`
    if (mode === 'rwaContract') return `${symbol}USDT`
    return String(symbol).replace(/USDT$/i, '') || symbol
}

function QuoteTabPanel({ activeMode, symbol, stockDetail, contractDetail, market }) {
    const { t } = useTranslation()
    const precision = activeMode === 'spot' ? 2 : Number(contractDetail?.pricePrecision ?? 2)
    const price = market?.latestPrice ?? stockDetail?.price ?? contractDetail?.price
    const changePercent =
        market?.changePercent ??
        stockDetail?.todaysChangePerc ??
        contractDetail?.upDownsScope ??
        contractDetail?.change_prec
    const high24 =
        pickFirstValue(market?.raw, ['high24', 'high']) ??
        pickFirstValue(stockDetail, ['high24', 'high']) ??
        pickFirstValue(contractDetail, ['high24', 'high', 'maxPrice'])
    const low24 =
        pickFirstValue(market?.raw, ['low24', 'low']) ??
        pickFirstValue(stockDetail, ['low24', 'low']) ??
        pickFirstValue(contractDetail, ['low24', 'low', 'minPrice'])
    const volume24 =
        pickFirstValue(market?.raw, ['volume24', 'volume']) ??
        pickFirstValue(stockDetail, ['volume24', 'volume']) ??
        pickFirstValue(contractDetail, ['volume24', 'volume', 'amount', 'vol'])
    const turnover =
        pickFirstValue(market?.raw, ['turnover24', 'turnover', 'amount24']) ??
        pickFirstValue(contractDetail, ['turnover24', 'turnover', 'amount24']) ??
        Number(volume24) * Number(price)
    const isNegative = Number(changePercent) < 0

    const priceText =
        price === undefined || price === null
            ? '--'
            : formatNumberWithCommasFixed2(price, '--', precision)
    const turnoverText =
        Number.isFinite(Number(turnover)) && Number(turnover) > 0 ? formatNumber(turnover) : '--'

    return (
        <View style={styles.tabPanel}>
            <View style={styles.tickerContainer} className="items-start">
                <VStack style={styles.tickerLeft}>
                    <AppText
                        className="font-[500]"
                        style={[
                            styles.tickerPrice,
                            {
                                color: isNegative
                                    ? FIXED_DARK_COLORS.downText
                                    : FIXED_DARK_COLORS.upText,
                            },
                        ]}
                        fontFamily="medium"
                        useFontForAllLanguages
                    >
                        {priceText}
                    </AppText>
                    <HStack style={styles.tickerSubRow}>
                        <AppText
                            style={[styles.tickerSubText, { color: FIXED_DARK_COLORS.text }]}
                            fontFamily="medium"
                            useFontForAllLanguages
                        >
                            ~{priceText}
                        </AppText>
                        {hasValue(changePercent) ? (
                            <AppText
                                style={[
                                    styles.tickerSubText,
                                    {
                                        color: isNegative
                                            ? FIXED_DARK_COLORS.downText
                                            : FIXED_DARK_COLORS.upText,
                                    },
                                ]}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {Number(changePercent) > 0 ? '+' : ''}
                                {truncateDecimals5(changePercent, 2)}%
                            </AppText>
                        ) : null}
                    </HStack>
                </VStack>
                <VStack style={styles.tickerRight}>
                    <HStack style={styles.tickerRow}>
                        <AppText
                            style={[styles.tickerLabel, { color: FIXED_DARK_COLORS.subtleText }]}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {t('stonks_24h_high')}
                        </AppText>
                        <AppText
                            style={[styles.tickerValue, { color: FIXED_DARK_COLORS.text }]}
                            fontFamily="medium"
                            useFontForAllLanguages
                        >
                            ${formatNumberWithCommasFixed2(high24, '--', precision)}
                        </AppText>
                    </HStack>
                    <HStack style={styles.tickerRow}>
                        <AppText
                            style={[styles.tickerLabel, { color: FIXED_DARK_COLORS.subtleText }]}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {t('stonks_24h_low')}
                        </AppText>
                        <AppText
                            style={[styles.tickerValue, { color: FIXED_DARK_COLORS.text }]}
                            fontFamily="medium"
                            useFontForAllLanguages
                        >
                            ${formatNumberWithCommasFixed2(low24, '--', precision)}
                        </AppText>
                    </HStack>
                    <HStack style={styles.tickerRow}>
                        <AppText
                            style={[styles.tickerLabel, { color: FIXED_DARK_COLORS.subtleText }]}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {t('stonks_24h_vol')} ({getVolumeUnitLabel(activeMode, symbol)})
                        </AppText>
                        <AppText
                            style={[styles.tickerValue, { color: FIXED_DARK_COLORS.text }]}
                            fontFamily="medium"
                            useFontForAllLanguages
                        >
                            {hasValue(volume24) ? formatNumber(volume24) : '--'}
                        </AppText>
                    </HStack>
                    <HStack style={styles.tickerRow}>
                        <AppText
                            style={[styles.tickerLabel, { color: FIXED_DARK_COLORS.subtleText }]}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {t('stonks_24h_turnover')} (USDT)
                        </AppText>
                        <AppText
                            style={[styles.tickerValue, { color: FIXED_DARK_COLORS.text }]}
                            fontFamily="medium"
                            useFontForAllLanguages
                        >
                            {turnoverText}
                        </AppText>
                    </HStack>
                </VStack>
            </View>

            <View style={styles.chartContainer}>
                <KLinePage
                    symbol={symbol}
                    type={resolveContractType(activeMode)}
                    isContract={activeMode !== 'spot'}
                    pricePrecision={contractDetail?.pricePrecision}
                />
                <View
                    pointerEvents="auto"
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    style={styles.edgeBackGestureArea}
                />
            </View>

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
                type="darkdeal"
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
        if (isCryptoContractMode || !symbol) {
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
                setStockDetail((prev) => ({
                    ...(isSameSymbol(prev?.symbol, symbol) ? prev : {}),
                    ...res.data,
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
    }, [i18n.language, isCryptoContractMode, spotPreview, symbol])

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
            setContractDetail(contractPreview)
        } else {
            setContractDetail(null)
        }

        getStockContractDetailBySymbol(symbol)
            .then((res) => {
                if (cancelled || requestId !== lastContractRequestRef.current) return
                if (!res?.data) return
                setContractDetail(res.data)
            })
            .catch((error) => {
                if (!cancelled && requestId === lastContractRequestRef.current) {
                    console.warn('[TradeDetails] fetchContractDetail error:', error)
                }
            })

        return () => {
            cancelled = true
        }
    }, [activeMode, contractPreview, symbol])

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
        if (activeTab === CHART_TABS.QUOTE) {
            return (
                <QuoteTabPanel
                    activeMode={activeMode}
                    symbol={symbol}
                    stockDetail={stockDetail}
                    contractDetail={contractDetail}
                    market={market}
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
                        market={market}
                    />
                )
            }

            return (
                <View style={styles.tabPanel}>
                    <OverviewTab
                        symbol={symbol}
                        currentUS={stockDetail}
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
                    <NewsTab currentUS={stockDetail} />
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
                    <NoDataIcon size={96} fill="rgba(255, 255, 255, 0.40)" />
                    <AppText
                        className="text-[12px] font-[400] text-center mt-[20px]"
                        style={[styles.emptyText, { color: FIXED_DARK_COLORS.subtleText }]}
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
            style={[
                FIXED_DARK_THEME,
                styles.safeArea,
                { backgroundColor: FIXED_DARK_COLORS.background },
            ]}
        >
            <StatusBar style="light" translucent={true} />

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
                        forceContractDialogDark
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
                        borderBottomColor: FIXED_DARK_COLORS.borderLine,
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
                                            activeTab === tab.key
                                                ? FIXED_DARK_COLORS.text
                                                : FIXED_DARK_COLORS.subtleText,
                                    },
                                ]}
                                fontFamily="medium"
                            >
                                {t(tab.labelKey)}
                            </AppText>
                            {activeTab === tab.key ? (
                                <View
                                    style={[
                                        styles.tabActiveDash,
                                        { backgroundColor: FIXED_DARK_COLORS.text },
                                    ]}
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
    tickerContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: proportionalScale(16),
        paddingVertical: proportionalVerticalScale(12),
    },
    tickerLeft: {
        justifyContent: 'center',
        flex: 1,
        alignItems: 'flex-start',
    },
    tickerPrice: {
        fontSize: proportionalFontScale(28),
        lineHeight: proportionalFontScale(36),
        textAlign: 'left',
    },
    tickerSubRow: {
        gap: proportionalScale(8),
        marginTop: proportionalVerticalScale(2),
        alignSelf: 'flex-start',
    },
    tickerSubText: {
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalFontScale(18),
        fontWeight: '500',
    },
    tickerRight: {
        flex: 1,
        gap: proportionalVerticalScale(4),
        alignItems: 'flex-start',
    },
    tickerRow: {
        width: '100%',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: proportionalScale(8),
        flexWrap: 'wrap',
    },
    tickerLabel: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalFontScale(16),
        flexShrink: 0,
    },
    tickerValue: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalFontScale(16),
        fontWeight: '500',
        textAlign: 'left',
        flexShrink: 0,
    },
    chartContainer: {
        flex: 1,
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
