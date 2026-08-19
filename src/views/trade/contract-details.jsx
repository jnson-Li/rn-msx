import { View, Pressable, ScrollView, StyleSheet, useWindowDimensions } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { HStack } from '@/components/ui'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import NetworkError from '@/assets/icon/NetworkError'
import { useDispatch, useSelector } from 'react-redux'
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
import { KLinePage } from '@/views/KLine'
import OpeningCountdownPanel from '@/components/OpeningCountdownPanel'
import { pickOpeningRouteParams, useOpeningQuoteMask } from '@/features/opening-countdown'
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

import { getDetailPageColors } from '@/theme/detailTheme'
import { ChartMarketPanel } from '@/features/trade/chart-market'

const EDGE_BACK_GESTURE_WIDTH = 28
const CHART_HEIGHT_SCREEN_RATIO = 0.7

// 详情请求失败后的后台指数避让重试参数
const DETAIL_RETRY_BASE_DELAY = 1000
const DETAIL_RETRY_MAX_DELAY = 30000

// 模块级内存缓存：保存每个标的最近一次成功的详情数据。
// 因为退出详情页会卸载组件、组件内的 ref/state 都会丢失，所以要放在模块级，
// 这样「再次进入同一标的」时即使断网请求失败，也能回填上一次缓存数据，用户无感。
const contractDetailCache = new Map()
const getContractDetailCacheKey = (layout, sym) => `${layout}:${String(sym || '')}`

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
    // 详情页跟随全局主题（原来这里强制深色，浅色模式下整页仍然是黑的）
    const theme = useSelector((state) => state.user.theme)
    const priceColorConfig = useSelector((state) => state.user.priceColorConfig)
    const colors = useMemo(
        () => getDetailPageColors(theme, priceColorConfig),
        [theme, priceColorConfig],
    )
    const isDarkTheme = theme !== 'light'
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
    const [detailLoading, setDetailLoading] = useState(true)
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
    const tabs = useMemo(() => {
        if (isRwaContractMode) return FULL_TAB_LIST
        return QUOTE_TAB_LIST
    }, [isRwaContractMode])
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
    // 详情数据返回前不强制精度：传 undefined 让报价按原值展示（不截断成 2 位），
    // 等详情接口返回后再用后端的 pricePrecision 格式化。
    const precision =
        detailContract?.pricePrecision == null ? undefined : Number(detailContract.pricePrecision)
    const resolvedContractType = isRwaContractMode ? 1 : 3
    const { isV2: isContractV2 } = useContractWsVersion(symbol)

    // ⚠️ marklist 必须保持引用稳定：写成 [symbol] 字面量的话，每次行情推送触发的重渲染都会
    // 生成新数组 -> useSyncTradeRealtimeTarget 的 useFocusEffect 重新执行 -> setTarget 换掉
    // target 对象 -> useTradeRealtimeMarket 的订阅 effect 依赖变化 -> 退订+重订。
    // 实测每秒约 3 帧 subscribe/unsubscribe 打在 /ws 上，且连接一直不断（所以 ?t= 恒为 0）。
    // 与 trade/index.jsx、trade-details.jsx 保持同一套写法。
    const marklist = useMemo(() => (symbol ? [symbol] : []), [symbol])

    useSyncTradeRealtimeTarget({
        mode: activeMode,
        symbol: symbol || '',
        marklist,
    })

    const { maskQuoteForOpening, openingContentVisible, onOpeningContentVisibleChange } =
        useOpeningQuoteMask(symbol, detailContract, routeContractInfo, route.params)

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
            if (selection?.selectionMode === 'cryptoSpot') {
                const baseSymbol =
                    formatMarketCryptoSpotBaseSymbol(nextSymbol) ||
                    normalizeRwaChartSymbol(nextSymbol)
                nav.dispatch(
                    StackActions.replace('CryptoSpotChartDetails', {
                        ...(item ?? {}),
                        symbol: baseSymbol,
                    }),
                )
                return
            }
            const nextMode = resolveContractDetailsMode({
                ...(item ?? {}),
                ...(selection ?? {}),
                symbol: nextSymbol,
                marketCategoryKey: selection?.category,
            })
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
        const openingSource = detailContract ?? routeContractInfo ?? route.params
        navigation.navigateToBottomTab('ContractPage', {
            mode,
            symbol,
            ...pickOpeningRouteParams(openingSource),
        })
    }, [detailContract, resolvedContractType, route.params, routeContractInfo, symbol])

    useEffect(() => {
        if (!symbol) return

        const fetchSeq = ++fetchSeqRef.current
        let isActive = true
        let retryTimer = null
        let attempt = 0
        const canUsePreview =
            contractPreview?.symbol && String(contractPreview.symbol) === String(symbol)
        const detailLayout = isSpotCryptoDetailLayout
            ? 'spot'
            : isRwaContractMode
              ? 'rwa'
              : 'crypto'
        const cacheKey = getContractDetailCacheKey(detailLayout, symbol)

        if (canUsePreview) {
            const previewDetail = normalizeDetailResponse(contractPreview, symbol)
            setDetailContract(previewDetail)
            dispatch(setCurrentContract({ ...previewDetail }))
        } else {
            // 没有预览数据时，优先回填该标的上一次成功的缓存数据（如有），避免断网/失败白屏
            const cachedDetail = contractDetailCache.get(cacheKey)
            if (cachedDetail) {
                setDetailContract(cachedDetail)
                dispatch(setCurrentContract({ ...cachedDetail }))
            } else {
                setDetailContract(null)
            }
        }

        setDetailRequestFailed(false)
        setDetailLoading(true)

        const detailLangParams = { lang: i18n.language }
        const requestDetail = () => {
            if (isSpotCryptoDetailLayout) {
                return {
                    promise: queryUsCryptoDetail(symbol, detailLangParams),
                    apiName: 'queryUsCryptoDetail',
                }
            }
            if (isRwaContractMode) {
                return {
                    promise: queryContractDetail(symbol, detailLangParams),
                    apiName: 'queryContractDetail',
                }
            }
            return {
                promise: getStockContractDetailBySymbol(symbol),
                apiName: 'getStockContractDetailBySymbol',
            }
        }

        const scheduleRetry = () => {
            // 首次失败立即重试一次，之后按指数避让在后台持续重试，页面保留上一次数据，用户无感
            const delay =
                attempt <= 1
                    ? 0
                    : Math.min(
                          DETAIL_RETRY_BASE_DELAY * Math.pow(2, attempt - 2),
                          DETAIL_RETRY_MAX_DELAY,
                      )
            retryTimer = setTimeout(runFetch, delay)
        }

        const handleFailure = (apiName, err) => {
            if (!isActive || fetchSeq !== fetchSeqRef.current) return
            console.warn(`[ContractDetails] ${apiName} error (attempt ${attempt}):`, err)
            // 首次请求返回后即结束 loading；失败时不覆盖已有数据，仅在无数据时暴露错误态
            setDetailLoading(false)
            setDetailRequestFailed(true)
            scheduleRetry()
        }

        function runFetch() {
            if (!isActive || fetchSeq !== fetchSeqRef.current) return
            attempt += 1
            const { promise, apiName } = requestDetail()
            promise
                .then((res) => {
                    if (!isActive || fetchSeq !== fetchSeqRef.current) return
                    if (res?.extra?.code !== 0 || !res?.data) {
                        handleFailure(apiName, new Error('invalid detail response'))
                        return
                    }
                    const normalizedDetail = normalizeDetailResponse(res.data, symbol)
                    contractDetailCache.set(cacheKey, normalizedDetail)
                    setDetailRequestFailed(false)
                    setDetailLoading(false)
                    setDetailContract(normalizedDetail)
                    dispatch(setCurrentContract({ ...normalizedDetail }))
                })
                .catch((err) => {
                    handleFailure(apiName, err)
                })
        }

        runFetch()

        return () => {
            isActive = false
            if (retryTimer) {
                clearTimeout(retryTimer)
            }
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
                removeClippedSubviews={false}
            >
                <TradeQuoteStatsPanel
                    activeMode={activeMode}
                    contractDetail={detailContract}
                    extInfo={extInfo}
                    market={market}
                    precision={precision}
                    // HTTP 详情未完成前保持骨架，避免 WS/预览价先闪再按精度重绘
                    httpQuoteReady={!detailLoading && !!detailContract && !detailRequestFailed}
                    maskQuoteForOpening={maskQuoteForOpening}
                />
                {/* 图表优先使用路由 symbol 首帧渲染，避免先显示旧标的再切换。 */}
                {symbol ? (
                    <View
                        style={[
                            styles.chartContainer,
                            { height: chartHeight, minHeight: chartHeight },
                        ]}
                    >
                        <OpeningCountdownPanel
                            mode={isRwaContractMode ? 'rwaContract' : 'cryptoContract'}
                            source={detailContract ?? routeContractInfo ?? route.params}
                            openTime={
                                detailContract?.open_time ??
                                detailContract?.openTime ??
                                routeContractInfo?.open_time ??
                                routeContractInfo?.openTime ??
                                route.params?.open_time ??
                                route.params?.openTime
                            }
                            openStatus={
                                detailContract?.open_status ??
                                detailContract?.openStatus ??
                                routeContractInfo?.open_status ??
                                routeContractInfo?.openStatus ??
                                route.params?.open_status ??
                                route.params?.openStatus
                            }
                            ticker={market}
                            tickerPrice={market?.latestPrice}
                            symbol={symbol}
                            icons={detailContract?.icon ?? detailContract?.logo}
                            product={detailContract?.product ?? (isRwaContractMode ? 2 : 3)}
                            onContentVisibleChange={onOpeningContentVisibleChange}
                        >
                            <KLinePage
                                key={`${symbol}-${resolvedContractType}`}
                                symbol={symbol}
                                type={resolvedContractType}
                                isContract={true}
                                contractWsV2={isContractV2}
                                pricePrecision={detailContract?.pricePrecision}
                            />
                        </OpeningCountdownPanel>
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
                {symbol && openingContentVisible ? (
                    <ChartMarketPanel
                        source={
                            isSpotCryptoDetailLayout
                                ? 'cryptoSpot'
                                : isRwaContractMode
                                  ? 'rwaContract'
                                  : 'cryptoContract'
                        }
                        contractType={resolvedContractType}
                        symbol={symbol}
                        quoteUnit="USDT"
                        pricePrecision={Number(precision ?? detailContract?.pricePrecision ?? 2)}
                        basePrice={market?.latestPrice}
                    />
                ) : null}
            </ScrollView>

            {!isSpotCryptoDetailLayout ? (
                <AppButton
                    style={[styles.bottomAction, { marginBottom: bottomActionMarginBottom }]}
                    textStyle={styles.tradeButtonText}
                    textClassName=""
                    onPress={handleTradePress}
                    // contrast 会跟随主题反色（浅色=黑底白字/深色=白底黑字）；
                    // 原来的 darkdeal 在浅色主题下是白底白字，等于按钮消失
                    type="contrast"
                >
                    {t('commonall_enterfield_btn_trade')}
                </AppButton>
            ) : (
                <View
                    className="bg-[--color-border-line]"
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
                        className="text-[--color-text-subtle]"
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

    // 有数据（含上一次成功的数据）时不展示错误页，后台会持续指数避让重试；仅无数据时兜底错误页
    const showLoadErrorState = detailRequestFailed && !detailLoading && !detailContract

    return (
        <View style={[styles.root, { backgroundColor: colors.background }]}>
            <StatusBar
                style={isDarkTheme ? 'light' : 'dark'}
                translucent={true}
                backgroundColor={colors.background}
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
                        forceContractDialogDark={isDarkTheme}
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
                        style={[styles.errorStateTitle, { color: colors.text }]}
                        className="text-center"
                        fontFamily="regular"
                    >
                        {t('market_list_error_title')}
                    </AppText>
                    <AppText
                        style={[styles.errorStateDesc, { color: colors.subtleText }]}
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
                                                    activeTab === tab.key
                                                        ? colors.text
                                                        : colors.subtleText,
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
                                                { backgroundColor: colors.text },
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
        // 底色改走 --color-border-line（深色值与原来的 rgba(255,255,255,0.12) 完全一致）
        alignItems: 'center',
        justifyContent: 'center',
    },
    spotDisabledBarText: {
        // 文字色改走 --color-text-subtle（深色值与原来的 rgba(255,255,255,0.5) 完全一致）
        fontSize: proportionalFontScale(16),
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
