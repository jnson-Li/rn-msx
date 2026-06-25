import { View, Pressable, ScrollView, StyleSheet, useWindowDimensions } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { HStack } from '@/components/ui'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import NetworkError from '@/assets/icon/NetworkError'
import { useDispatch } from 'react-redux'
import { useRef, useState, useEffect, useMemo, useCallback } from 'react'
import navigation from '@/navigation/navigation'
import {
    queryContractDetail,
    getStockContractDetailBySymbol,
    getCryptoContractProductDetail,
} from '@/api/contract'
import { queryStockExtInfo, queryUsCryptoDetail, queryUsCryptoProductDetail } from '@/api/us-trade'
import { formatMarketCryptoSpotBaseSymbol } from '@/utils/marketCryptoSpotSymbol'
import { useTranslation } from 'react-i18next'
import { StackActions, useNavigation } from '@react-navigation/native'
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import Icon from '@/components/Icon'
import TradePageSymbolHeader from '@/features/trade/shared/components/TradePageSymbolHeader'
import { setCurrentContract } from '@/store/slices/contractslices'
import { vars } from 'nativewind'
import { KLinePage } from '@/views/KLine'
import TradeQuoteStatsPanel from '@/views/trade/components/TradeQuoteStatsPanel'
import OverviewTab from '@/views/stonks100-details-v2/components/OverviewTab'
import NewsTab from '@/views/stonks100-details-v2/components/NewsTab'
import FinanceTab from '@/views/stonks100-details-v2/components/FinanceTab'
import { useTradeMarketRealtime } from '@/features/trade/shared/context/TradeRealtimeContext'
import { useContractWsVersion } from '@/features/trade/shared/hooks/useContractWsVersion'
import { useSyncTradeRealtimeTarget } from '@/features/trade/shared/hooks/useSyncTradeRealtimeTarget'
import { resolveContractDetailsMode } from '@/features/trade/shared/utils/contractDetailsRoute'
import TradeContractOverviewTab from '@/views/trade/components/TradeContractOverviewTab'
import { buildStonks100ChartNavParams, normalizeRwaChartSymbol } from '@/utils/rwaSpotChartNav'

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

const QUOTE_TAB_LIST = [
    { key: CHART_TABS.QUOTE, labelKey: 'stonks_chart_tab_quote' },
    { key: CHART_TABS.OVERVIEW, labelKey: 'stonks_chart_tab_overview' },
]

const normalizeSymbol = (value) => String(value || '').replace(/\.M$/i, '')
const isCryptoContractSymbol = (value) => /USDT$/i.test(String(value || '').trim())
const getModeByMarketCategory = (marketCategoryKey) => {
    if (marketCategoryKey === 'crypto' || marketCategoryKey === 'crypto_futures') {
        return 'cryptoContract'
    }
    if (marketCategoryKey === 'rwa' || marketCategoryKey === 'rwa_futures') {
        return 'rwaContract'
    }
    return null
}

const getModeHint = (value) => {
    if (!value) return null

    const rawMode = String(value?.selectionMode ?? value?.mode ?? '').trim()
    if (rawMode === 'rwaContract' || rawMode === 'cryptoContract') return rawMode
    if (rawMode === 'cryptoSpot') return 'cryptoContract'

    const productType = Number(
        value?.product ?? value?.coType ?? value?.favoriteType ?? value?.type,
    )

    if (productType === 1 || productType === 2) return 'rwaContract'
    if (productType === 3) return 'cryptoContract'

    return null
}
// 详情接口的 type 是异步返回的，首屏先根据路由和预览数据推断模式，
// 避免 RWA 合约进来时先按加密合约渲染一帧，导致头部和 tab 闪动。
const resolveContractMode = ({
    explicitMode,
    detailContract,
    previewContract,
    marketCategoryKey,
    symbol,
}) => {
    if (explicitMode === 'rwaContract' || explicitMode === 'cryptoContract') return explicitMode

    const detailMode = getModeHint(detailContract)
    if (detailMode) return detailMode

    const previewMode = getModeHint(previewContract)
    if (previewMode) return previewMode

    const marketMode = getModeByMarketCategory(marketCategoryKey)
    if (marketMode) return marketMode

    if (symbol && !isCryptoContractSymbol(symbol)) return 'rwaContract'
    return 'cryptoContract'
}

const getMessageSymbol = (data) => {
    const messageSymbol = String(data?.symbol || '')
    const colonSymbol = messageSymbol.split(':')?.[1]

    if (colonSymbol) return normalizeSymbol(colonSymbol)

    const parts = messageSymbol.split('_')
    if (parts.length >= 3) return normalizeSymbol(parts[1])

    return normalizeSymbol(messageSymbol)
}
const hasValue = (value) => value !== undefined && value !== null && value !== ''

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

export default function TradeContractDetails({ route }) {
    const nav = useNavigation()
    const { t, i18n } = useTranslation()
    const insets = useSafeAreaInsets()
    const dispatch = useDispatch()
    const fetchSeqRef = useRef(0)
    const { height: windowHeight } = useWindowDimensions()
    const { market } = useTradeMarketRealtime()
    const routeContractInfo = route.params?.contractInfo
    const routeSymbol = route.params?.symbol
    const marketCategoryKey = route.params?.marketCategoryKey
    const routeMode = route.params?.mode
    const routeModeSource = useMemo(
        () =>
            routeContractInfo
                ? {
                      ...routeContractInfo,
                      mode: routeMode,
                      marketCategoryKey,
                      symbol: routeSymbol,
                  }
                : {
                      mode: routeMode,
                      marketCategoryKey,
                      symbol: routeSymbol,
                  },
        [marketCategoryKey, routeContractInfo, routeMode, routeSymbol],
    )
    const [symbol, setSymbol] = useState(routeSymbol ?? '')
    const [selectedMode, setSelectedMode] = useState(() =>
        resolveContractDetailsMode(routeModeSource),
    )
    const [contractPreview, setContractPreview] = useState(() =>
        routeContractInfo?.symbol && String(routeContractInfo.symbol) === String(routeSymbol)
            ? routeContractInfo
            : null,
    )
    const [detailContract, setDetailContract] = useState(() => {
        if (routeContractInfo?.symbol && String(routeContractInfo.symbol) === String(routeSymbol)) {
            return normalizeDetailResponse(routeContractInfo, routeSymbol)
        }
        return null
    })
    const [activeTab, setActiveTab] = useState(CHART_TABS.QUOTE)
    const [detailLoading, setDetailLoading] = useState(false)
    const [extInfo, setExtInfo] = useState(null)
    const [extLoading, setExtLoading] = useState(false)
    const [detailRequestFailed, setDetailRequestFailed] = useState(false)
    const [refreshNonce, setRefreshNonce] = useState(0)
    const [retryingError, setRetryingError] = useState(false)
    const [cryptoProductDetail, setCryptoProductDetail] = useState(null)

    // 详情页现在优先信任路由 mode / 选择器 selectionMode；
    // 只有旧入口没传完整参数时，才退回到详情/预览数据做一次轻量兜底。
    const activeMode = useMemo(
        () =>
            resolveContractMode({
                explicitMode: selectedMode,
                detailContract,
                previewContract: contractPreview ?? routeContractInfo,
                marketCategoryKey,
                symbol,
            }),
        [
            contractPreview,
            detailContract,
            marketCategoryKey,
            routeContractInfo,
            selectedMode,
            symbol,
        ],
    )
    const isRwaContractMode = activeMode === 'rwaContract'
    const isSpotCryptoDetailLayout = useMemo(
        () => marketCategoryKey === 'crypto',
        [marketCategoryKey],
    )
    const tabs = useMemo(
        () => (isRwaContractMode ? FULL_TAB_LIST : QUOTE_TAB_LIST),
        [isRwaContractMode],
    )
    const extInfoSymbol = useMemo(
        () => normalizeRwaChartSymbol(detailContract?.symbol || symbol),
        [detailContract?.symbol, symbol],
    )
    const chartHeight = useMemo(
        () => Math.round(windowHeight * CHART_HEIGHT_SCREEN_RATIO),
        [windowHeight],
    )
    const bottomActionMarginBottom = useMemo(
        () => Math.max(insets.bottom, proportionalVerticalScale(12)),
        [insets.bottom],
    )
    const precision = Number(detailContract?.pricePrecision ?? 2)
    const resolvedContractType = isRwaContractMode ? 1 : 3
    const { isV2: isContractV2 } = useContractWsVersion(symbol)

    useSyncTradeRealtimeTarget({
        mode: activeMode,
        symbol: symbol || '',
    })

    useEffect(() => {
        if (!routeSymbol) return
        setSymbol(routeSymbol)
        setSelectedMode(resolveContractDetailsMode(routeModeSource))
        if (routeContractInfo?.symbol && String(routeContractInfo.symbol) === String(routeSymbol)) {
            setContractPreview(routeContractInfo)
        } else {
            setContractPreview(null)
        }
    }, [routeContractInfo, routeModeSource, routeSymbol])

    useEffect(() => {
        if (tabs.some((tab) => tab.key === activeTab)) return
        setActiveTab(CHART_TABS.QUOTE)
    }, [activeTab, tabs])

    const handleContractSymbolSelect = useCallback(
        (nextSymbol, selection) => {
            if (!nextSymbol) return
            const item = selection?.item
            if (selection?.selectionMode === 'spot') {
                const params = buildStonks100ChartNavParams(item ?? { symbol: nextSymbol }) ?? {
                    symbol: normalizeRwaChartSymbol(nextSymbol),
                }
                nav.dispatch(StackActions.replace('Stonks100ChartDetailsV2', params))
                return
            }
            const nextMode = resolveContractDetailsMode({
                ...(item ?? {}),
                ...(selection ?? {}),
                symbol: nextSymbol,
                marketCategoryKey: selection?.category,
            })
            // console.log('[TradeContractDetails] handleContractSymbolSelect', {
            //     currentSymbol: symbol,
            //     currentSelectedMode: selectedMode,
            //     nextSymbol,
            //     selection,
            //     resolvedNextMode: nextMode,
            //     item: item
            //         ? {
            //               symbol: item?.symbol,
            //               name: item?.name,
            //               nameZh: item?.nameZh,
            //               product: item?.product,
            //               favoriteType: item?.favoriteType,
            //               type: item?.type,
            //               coType: item?.coType,
            //           }
            //         : null,
            // })
            setSymbol(nextSymbol)
            if (nextMode) {
                setSelectedMode(nextMode)
            }
            setContractPreview(
                item
                    ? {
                          ...item,
                          symbol: nextSymbol,
                          selectionMode: selection?.selectionMode,
                      }
                    : null,
            )
        },
        [nav, selectedMode, symbol],
    )

    const handleTradePress = useCallback(() => {
        if (!symbol) return
        const mode = resolvedContractType === 1 ? 'rwaContract' : 'cryptoContract'
        navigation.navigateToBottomTab('ContractPage', {
            mode,
            symbol,
        })
    }, [resolvedContractType, symbol])

    useEffect(() => {
        if (!symbol) return

        const fetchSeq = ++fetchSeqRef.current
        let isActive = true
        const canUsePreview =
            contractPreview?.symbol && String(contractPreview.symbol) === String(symbol)

        if (canUsePreview) {
            const previewDetail = normalizeDetailResponse(contractPreview, symbol)
            setDetailContract(previewDetail)
            dispatch(setCurrentContract({ ...previewDetail }))
        } else {
            setDetailContract(null)
        }

        setDetailRequestFailed(false)
        setDetailLoading(true)

        const detailLangParams = { lang: i18n.language }
        let fetchDetail
        let apiName
        if (isSpotCryptoDetailLayout) {
            const spotSymbol =
                formatMarketCryptoSpotBaseSymbol(symbol) || String(symbol || '').trim()
            fetchDetail = queryUsCryptoDetail(symbol, detailLangParams)
            apiName = 'queryUsCryptoDetail'
        } else if (isRwaContractMode) {
            fetchDetail = queryContractDetail(symbol, detailLangParams)
            apiName = 'queryContractDetail'
        } else {
            fetchDetail = getStockContractDetailBySymbol(symbol)
            apiName = 'getStockContractDetailBySymbol'
        }

        fetchDetail
            .then((res) => {
                if (!isActive || fetchSeq !== fetchSeqRef.current) return
                if (res?.extra?.code !== 0 || !res?.data) {
                    setDetailRequestFailed(true)
                    return
                }
                const normalizedDetail = normalizeDetailResponse(res.data, symbol)
                setDetailRequestFailed(false)
                setDetailContract(normalizedDetail)
                dispatch(setCurrentContract({ ...normalizedDetail }))
            })
            .catch((err) => {
                if (!isActive || fetchSeq !== fetchSeqRef.current) return
                console.warn(`[ContractDetails] ${apiName} error:`, err)
                setDetailRequestFailed(true)
            })
            .finally(() => {
                if (isActive && fetchSeq === fetchSeqRef.current) {
                    setDetailLoading(false)
                }
            })

        return () => {
            isActive = false
        }
    }, [
        contractPreview,
        dispatch,
        i18n.language,
        isRwaContractMode,
        isSpotCryptoDetailLayout,
        refreshNonce,
        symbol,
    ])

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
    }, [extInfoSymbol, i18n.language, isRwaContractMode, refreshNonce])

    useEffect(() => {
        if (!symbol) return undefined

        setCryptoProductDetail(null)

        const fetchProductDetail = isSpotCryptoDetailLayout
            ? queryUsCryptoProductDetail(symbol)
            : getCryptoContractProductDetail(symbol)

        fetchProductDetail
            .then((res) => {
                if (res?.extra?.code === 0 || res?.code === 0) {
                    setCryptoProductDetail(res?.data ?? null)
                } else {
                    setCryptoProductDetail(null)
                }
            })
            .catch((err) => {
                console.warn('[ContractDetails] fetchCryptoProductDetail error:', err)
            })
    }, [isSpotCryptoDetailLayout, symbol, refreshNonce])

    const handleDetailRetry = useCallback(() => {
        setRetryingError(true)
        setDetailRequestFailed(false)
        setRefreshNonce((prev) => prev + 1)
    }, [])

    useEffect(() => {
        if (detailLoading) {
            setRetryingError(false)
        }
    }, [detailLoading])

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
                {/* 图表优先使用路由 symbol 首帧渲染，避免先显示旧标的再切换。 */}
                {symbol ? (
                    <View
                        style={[
                            styles.chartContainer,
                            { height: chartHeight, minHeight: chartHeight },
                        ]}
                    >
                        <KLinePage
                            key={`${symbol}-${resolvedContractType}`}
                            symbol={symbol}
                            type={resolvedContractType}
                            isContract={true}
                            contractWsV2={isContractV2}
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
                    style={[styles.bottomAction, { marginBottom: bottomActionMarginBottom }]}
                    textStyle={styles.tradeButtonText}
                    textClassName=""
                    onPress={handleTradePress}
                    type="darkdeal"
                >
                    {t('commonall_enterfield_btn_trade')}
                </AppButton>
            ) : (
                <View
                    style={[
                        styles.bottomAction,
                        styles.spotDisabledBar,
                        { marginBottom: bottomActionMarginBottom },
                    ]}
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

        const detailSummary = detailContract ?? (symbol ? { symbol } : null)

        if (activeTab === CHART_TABS.OVERVIEW) {
            if (isRwaContractMode) {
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
            return (
                <TradeContractOverviewTab
                    symbol={symbol}
                    activeMode={activeMode}
                    contractDetail={detailContract}
                    extInfo={extInfo}
                    cryptoProductDetail={cryptoProductDetail}
                    isSpotCryptoDetailLayout={isSpotCryptoDetailLayout}
                />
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

    const showLoadErrorState = detailRequestFailed && !detailLoading // && !detailContract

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
                        symbol={symbol}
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

            {showLoadErrorState ? (
                <View style={styles.errorStateWrap}>
                    <NetworkError size={112} />
                    <AppText
                        style={styles.errorStateTitle}
                        className="text-center"
                        fontFamily="regular"
                    >
                        {t('market_list_error_title')}
                    </AppText>
                    <AppText
                        style={[styles.errorStateDesc, { color: FIXED_DARK_COLORS.subtleText }]}
                        className="text-center"
                        fontFamily="regular"
                    >
                        {t('market_list_error_network_retry')}
                    </AppText>
                    <AppButton
                        type="black"
                        disabled={retryingError}
                        style={styles.errorRetryButton}
                        textStyle={styles.errorRetryButtonText}
                        onPress={handleDetailRetry}
                    >
                        {retryingError ? '...' : t('commonall_btn_reload')}
                    </AppButton>
                </View>
            ) : (
                <>
                    <View
                        style={[
                            // styles.tabBarWrap,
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
                </>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        paddingTop: proportionalVerticalScale(16),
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
        paddingHorizontal: proportionalScale(20),
        alignItems: 'center',
    },
    tabItem: {
        position: 'relative',
        // paddingTop: proportionalVerticalScale(12),
        // paddingBottom: proportionalVerticalScale(12),
        height: proportionalVerticalScale(44),
        justifyContent: 'center',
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
    bottomAction: {
        height: proportionalVerticalScale(44),
        marginHorizontal: proportionalVerticalScale(16),
        marginTop: proportionalVerticalScale(16),
        borderRadius: proportionalVerticalScale(22),
    },
    tradeButtonText: {
        fontSize: proportionalFontScale(16),
        fontWeight: '500',
    },
    spotDisabledBar: {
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
    errorStateWrap: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: proportionalScale(32),
    },
    errorStateTitle: {
        marginTop: proportionalVerticalScale(20),
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        color: FIXED_DARK_COLORS.text,
    },
    errorStateDesc: {
        marginTop: proportionalVerticalScale(8),
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalFontScale(18),
    },
    errorRetryButton: {
        minWidth: proportionalScale(132),
        height: proportionalVerticalScale(40),
        marginTop: proportionalVerticalScale(24),
        borderRadius: proportionalVerticalScale(20),
        justifyContent: 'center',
    },
    errorRetryButtonText: {
        fontSize: proportionalFontScale(14),
        fontWeight: '500',
    },
    emptyText: {
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalFontScale(19),
    },
})
