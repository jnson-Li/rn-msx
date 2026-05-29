import { View, Pressable, ScrollView, StyleSheet, useWindowDimensions } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { HStack } from '@/components/ui'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import { useDispatch } from 'react-redux'
import { useRef, useState, useEffect, useMemo, useCallback } from 'react'
import navigation from '@/navigation/navigation'
import { getStockContractDetailBySymbol } from '@/api/contract'
import { queryStockExtInfo } from '@/api/us-trade'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Icon from '@/components/Icon'
import TradePageSymbolHeader from '@/features/trade/shared/components/TradePageSymbolHeader'
import { useTradingData } from '@/hooks/useTradingData'
import { setCurrentContract } from '@/store/slices/contractslices'
import { vars } from 'nativewind'
import { KLinePage } from '@/views/KLine'
import TradeQuoteStatsPanel from '@/views/trade/components/TradeQuoteStatsPanel'
import OverviewTab from '@/views/stonks100-details-v2/components/OverviewTab'
import NewsTab from '@/views/stonks100-details-v2/components/NewsTab'
import FinanceTab from '@/views/stonks100-details-v2/components/FinanceTab'
import { useTradeMarketRealtime } from '@/features/trade/shared/context/TradeRealtimeContext'
import { useSyncTradeRealtimeTarget } from '@/features/trade/shared/hooks/useSyncTradeRealtimeTarget'
import { normalizeRwaChartSymbol } from '@/utils/rwaSpotChartNav'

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
    '--color-text-perpetual': '#FEAE2B',
    '--color-bg-perpetual-t16': 'rgba(254, 174, 43, 0.20)',
    '--color-border-line': 'rgba(255, 255, 255, 0.12)',
})

const FIXED_DARK_COLORS = {
    background: '#000000',
    text: '#ffffff',
    subtleText: 'rgba(255, 255, 255, 0.5)',
    borderLine: 'rgba(255, 255, 255, 0.12)',
}

const EDGE_BACK_GESTURE_WIDTH = 28
const CHART_HEIGHT_SCREEN_RATIO = 0.7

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

const QUOTE_TAB_LIST = [{ key: CHART_TABS.QUOTE, labelKey: 'stonks_chart_tab_quote' }]

const normalizeSymbol = (value) => String(value || '').replace(/\.M$/i, '')

const getMessageSymbol = (data) => {
    const messageSymbol = String(data?.symbol || '')
    const colonSymbol = messageSymbol.split(':')?.[1]

    if (colonSymbol) return normalizeSymbol(colonSymbol)

    const parts = messageSymbol.split('_')
    if (parts.length >= 3) return normalizeSymbol(parts[1])

    return normalizeSymbol(messageSymbol)
}

const resolveActiveMode = (contractType) =>
    Number(contractType) === 1 ? 'rwaContract' : 'cryptoContract'

export default function TradeContractDetails({ route }) {
    const nav = useNavigation()
    const { t, i18n } = useTranslation()
    const insets = useSafeAreaInsets()
    const dispatch = useDispatch()
    const fetchSeqRef = useRef(0)
    const { height: windowHeight } = useWindowDimensions()
    const { market } = useTradeMarketRealtime()
    const routeContractInfo = route.params?.contractInfo
    const detailSymbol = route.params?.symbol
    const marketCategoryKey = route.params?.marketCategoryKey
    const [detailContract, setDetailContract] = useState(
        routeContractInfo?.symbol && String(routeContractInfo.symbol) === String(detailSymbol)
            ? routeContractInfo
            : null,
    )
    const [activeTab, setActiveTab] = useState(CHART_TABS.QUOTE)
    const [detailLoading, setDetailLoading] = useState(false)
    const [extInfo, setExtInfo] = useState(null)
    const [extLoading, setExtLoading] = useState(false)

    const activeMode = useMemo(
        () => resolveActiveMode(detailContract?.type),
        [detailContract?.type],
    )
    const isRwaContractMode = activeMode === 'rwaContract'
    const tabs = useMemo(
        () => (isRwaContractMode ? FULL_TAB_LIST : QUOTE_TAB_LIST),
        [isRwaContractMode],
    )
    const extInfoSymbol = useMemo(
        () => normalizeRwaChartSymbol(detailContract?.symbol || detailSymbol),
        [detailContract?.symbol, detailSymbol],
    )
    const chartHeight = useMemo(
        () => Math.round(windowHeight * CHART_HEIGHT_SCREEN_RATIO),
        [windowHeight],
    )
    const precision = Number(detailContract?.pricePrecision ?? 2)

    useTradingData([])

    useSyncTradeRealtimeTarget({
        mode: activeMode,
        symbol: detailSymbol || '',
    })

    useEffect(() => {
        if (tabs.some((tab) => tab.key === activeTab)) return
        setActiveTab(CHART_TABS.QUOTE)
    }, [activeTab, tabs])

    const handleContractSymbolSelect = useCallback(
        (nextSymbol, selection) => {
            if (!nextSymbol) return
            const item = selection?.item
            nav.replace('ContractDetails', {
                symbol: nextSymbol,
                contractInfo: item ? { ...item, symbol: nextSymbol } : undefined,
                marketCategoryKey,
            })
        },
        [marketCategoryKey, nav],
    )

    const handleTradePress = useCallback(() => {
        const contractType = detailContract?.type
        if (contractType == null) return

        const mode = contractType === 1 ? 'rwaContract' : 'cryptoContract'
        navigation.navigateToBottomTab('ContractPage', {
            mode,
            symbol: detailSymbol,
        })
    }, [detailContract?.type, detailSymbol])

    useEffect(() => {
        if (!detailSymbol) return

        const fetchSeq = ++fetchSeqRef.current
        let isActive = true

        if (
            routeContractInfo?.symbol &&
            String(routeContractInfo.symbol) === String(detailSymbol)
        ) {
            setDetailContract(routeContractInfo)
            dispatch(setCurrentContract({ ...routeContractInfo }))
            return () => {
                isActive = false
            }
        }

        setDetailLoading(true)
        setDetailContract(null)

        getStockContractDetailBySymbol(detailSymbol)
            .then((res) => {
                if (!isActive || fetchSeq !== fetchSeqRef.current) return
                setDetailContract({ ...res.data })
                dispatch(setCurrentContract({ ...res.data }))
            })
            .catch((err) => {
                if (!isActive || fetchSeq !== fetchSeqRef.current) return
                console.log('getStockContractDetailBySymbol error:', err)
            })
            .finally(() => {
                if (isActive && fetchSeq === fetchSeqRef.current) {
                    setDetailLoading(false)
                }
            })

        return () => {
            isActive = false
        }
    }, [dispatch, detailSymbol, routeContractInfo])

    useEffect(() => {
        if (!isRwaContractMode || !extInfoSymbol) {
            setExtInfo(null)
            setExtLoading(false)
            return undefined
        }

        let cancelled = false
        setExtInfo(null)
        setExtLoading(true)

        queryStockExtInfo({ symbol: extInfoSymbol })
            .then((res) => {
                if (cancelled) return
                if (res?.extra?.code === 0 || res?.code === 0) {
                    setExtInfo(res?.data ?? null)
                } else {
                    setExtInfo(null)
                }
            })
            .catch((error) => {
                if (!cancelled) {
                    console.warn('[ContractDetails] fetchExtInfo error:', error)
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
    }, [extInfoSymbol, i18n.language, isRwaContractMode])

    const isSpotCryptoDetailLayout = useMemo(
        () => marketCategoryKey === 'crypto',
        [marketCategoryKey],
    )

    const renderQuoteTab = () => (
        <View style={styles.tabPanel}>
            <ScrollView
                style={styles.quoteScrollView}
                contentContainerStyle={styles.quoteScrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <TradeQuoteStatsPanel
                    activeMode={activeMode}
                    contractDetail={detailContract}
                    extInfo={extInfo}
                    market={market}
                    precision={precision}
                />
                {detailContract?.symbol && detailContract?.type ? (
                    <View
                        style={[
                            styles.chartContainer,
                            { height: chartHeight, minHeight: chartHeight },
                        ]}
                    >
                        <KLinePage
                            key={`${detailContract.symbol}-${detailContract.type}`}
                            symbol={detailContract.symbol}
                            type={detailContract.type}
                            isContract={true}
                            pricePrecision={detailContract?.pricePrecision}
                        />
                        <View
                            pointerEvents="auto"
                            accessibilityElementsHidden
                            importantForAccessibility="no-hide-descendants"
                            style={styles.edgeBackGestureArea}
                        />
                    </View>
                ) : (
                    <View style={{ height: chartHeight }} />
                )}
            </ScrollView>

            {!isSpotCryptoDetailLayout ? (
                <AppButton
                    style={styles.tradeButton}
                    textStyle={styles.tradeButtonText}
                    textClassName=""
                    onPress={handleTradePress}
                    type="darkdeal"
                >
                    {t('commonall_enterfield_btn_trade')}
                </AppButton>
            ) : (
                <View
                    style={styles.spotDisabledBar}
                    pointerEvents="none"
                    accessibilityRole="text"
                    accessibilityState={{ disabled: true }}
                >
                    <AppText
                        fontFamily="medium"
                        style={styles.spotDisabledBarText}
                        useFontForAllLanguages
                    >
                        {t('spot_crypto_not_yet_listed')}
                    </AppText>
                </View>
            )}
        </View>
    )

    const renderActiveTabPanel = () => {
        if (activeTab === CHART_TABS.QUOTE) {
            return renderQuoteTab()
        }

        const detailSummary = detailContract ?? (detailSymbol ? { symbol: detailSymbol } : null)

        if (activeTab === CHART_TABS.OVERVIEW) {
            return (
                <View style={styles.tabPanel}>
                    <OverviewTab
                        symbol={extInfoSymbol}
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
        <View
            style={[
                FIXED_DARK_THEME,
                styles.root,
                { backgroundColor: FIXED_DARK_COLORS.background },
            ]}
        >
            <StatusBar
                style="light"
                translucent={true}
                backgroundColor={FIXED_DARK_COLORS.background}
            />

            <HStack
                className="items-center w-full"
                style={[styles.headerRow, { paddingTop: insets.top }]}
            >
                <Pressable onPress={() => nav.goBack()} style={styles.backButton}>
                    <Icon size={18} className="text-[--color-text]" icon="&#xe6e1;" />
                </Pressable>
                <View style={styles.headerContent}>
                    <TradePageSymbolHeader
                        activeMode={activeMode}
                        symbol={detailSymbol}
                        contractDetailOverride={detailContract}
                        onContractSymbolSelect={handleContractSymbolSelect}
                        forceContractDialogDark
                        disableSymbolPicker={isSpotCryptoDetailLayout}
                        spotCryptoDetailLayout={isSpotCryptoDetailLayout}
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
        </View>
    )
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
    },
    headerRow: {
        paddingHorizontal: proportionalScale(16),
    },
    backButton: {
        width: proportionalScale(22),
        height: proportionalScale(28),
        justifyContent: 'center',
        marginRight: proportionalScale(8),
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
    spotDisabledBar: {
        height: proportionalVerticalScale(44),
        marginHorizontal: proportionalVerticalScale(16),
        marginVertical: proportionalVerticalScale(16),
        borderRadius: proportionalVerticalScale(22),
        backgroundColor: 'rgba(255, 255, 255, 0.12)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    spotDisabledBarText: {
        fontSize: proportionalFontScale(16),
        color: 'rgba(255, 255, 255, 0.5)',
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
