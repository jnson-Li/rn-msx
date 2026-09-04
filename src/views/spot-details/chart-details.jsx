import { View, StyleSheet, Pressable, ScrollView, useWindowDimensions } from 'react-native'
import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { useTranslation } from 'react-i18next'
import {
    queryUsStocksDetail,
    queryUsStocksList,
    queryStockExtInfo,
    queryUsCryptoProductDetail,
} from '@/api/us-trade.js'
import { normalizeRwaChartSymbol } from '@/utils/rwaSpotChartNav'
import DetailHeader from './components/DetailHeader'
import { KLinePage } from '../KLine'
import OpeningCountdownPanel from '@/components/OpeningCountdownPanel'
import { pickOpeningRouteParams, useOpeningQuoteMask } from '@/features/opening-countdown'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
import AppButton from '@/components/AppButton'
import { useIsFocused } from '@react-navigation/native'
import navigation from '@/navigation/navigation'
import { emitter } from '@/utils/bus'
import { HStack } from '@/components/ui'
import TradeQuoteStatsPanel from '@/views/trade/components/TradeQuoteStatsPanel'
import { useSpotTicker } from '@/views/spot-details/hooks/useSpotTicker'
import Separator from '@/components/Separator'
import SearchStonksList from '@/views/home/components/SearchStonksList'
import {
    Actionsheet,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
    ActionsheetBackdrop,
} from '@/components/ui/actionsheet'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import NetworkError from '@/assets/icon/NetworkError'
import NewsTab from './components/NewsTab'
import FinanceTab from './components/FinanceTab'
import TradeContractOverviewTab from '@/views/trade/components/TradeContractOverviewTab'
import AppText from '@/components/AppText'
import { useSelector } from 'react-redux'
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated'
import { getPriceColorModeConfig } from '@/utils/priceColorMode'
import { getDetailPageColors } from '@/theme/detailTheme'
import { ChartMarketPanel } from '@/features/trade/chart-market'

const scaleUpFont = (size) => proportionalFontScale(size)
const EDGE_BACK_GESTURE_WIDTH = 28
const CHART_HEIGHT_SCREEN_RATIO = 0.7

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        paddingTop: proportionalVerticalScale(16),
    },
    chartContainer: {
        overflow: 'hidden',
    },
    quoteScrollView: {
        flex: 1,
    },
    quoteScrollContent: {
        paddingBottom: proportionalVerticalScale(12),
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
    tabPanel: {
        flex: 1,
    },
    hiddenTabPanel: {
        flex: 1,
        display: 'none',
    },
    tabScrollContainer: {
        marginBottom: proportionalVerticalScale(16),
    },
    tabViewport: {
        width: '100%',
        overflow: 'hidden',
    },
    tabContent: {
        alignSelf: 'flex-start',
    },
    tabRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: proportionalScale(20),
        alignSelf: 'flex-start',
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
        // borderRadius: proportionalScale(2),
    },
    emptyStateWrap: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    bottomAction: {
        height: proportionalVerticalScale(44),
        marginHorizontal: proportionalScale(16),
        marginTop: proportionalVerticalScale(16),
        borderRadius: proportionalVerticalScale(22),
    },
    authButtonText: {
        fontSize: proportionalFontScale(16),
        fontWeight: '500',
    },
    dragIndicator: {
        width: proportionalScale(40),
        marginBottom: proportionalVerticalScale(12),
    },
    sheetTitle: {
        fontSize: proportionalFontScale(20),
        lineHeight: proportionalFontScale(28),
        paddingHorizontal: proportionalScale(16),
        paddingVertical: proportionalVerticalScale(4),
    },
    noDataText: {
        fontSize: scaleUpFont(13),
        lineHeight: scaleUpFont(19),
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
        lineHeight: proportionalVerticalScale(18),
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
})

const CHART_TABS = {
    QUOTE: 'quote',
    OVERVIEW: 'overview',
    NEWS: 'news',
    FINANCE: 'finance',
    REPORT: 'report',
}

const TAB_LIST = [
    { key: CHART_TABS.QUOTE, labelKey: 'stonks_chart_tab_quote' },
    { key: CHART_TABS.OVERVIEW, labelKey: 'stonks_chart_tab_overview' },
    // { key: CHART_TABS.NEWS, labelKey: 'stonks_chart_tab_news' },
    // { key: CHART_TABS.FINANCE, labelKey: 'stonks_chart_tab_finance' },
    // { key: CHART_TABS.REPORT, labelKey: 'stonks_chart_tab_report' },
]
const Stonks100ChartDetails = ({ route }) => {
    const detailInfo = route?.params?.params || route?.params || {}
    const routeSymbol = normalizeRwaChartSymbol(detailInfo?.symbol)
    const { i18n, t } = useTranslation()
    const { height: windowHeight } = useWindowDimensions()
    const insets = useSafeAreaInsets()
    // 详情页跟随全局主题（原来这里强制深色，浅色模式下整页仍然是黑的）
    const { priceColorMode, theme } = useSelector((state) => state.user)
    const priceColorConfig = useMemo(
        () => getPriceColorModeConfig(priceColorMode, theme),
        [priceColorMode, theme],
    )
    const colors = useMemo(
        () => getDetailPageColors(theme, priceColorConfig),
        [theme, priceColorConfig],
    )
    const isDarkTheme = theme !== 'light'
    const [currentUS, setCurrentUS] = useState(() =>
        detailInfo && typeof detailInfo === 'object' ? detailInfo : {},
    )
    const isFocused = useIsFocused()
    const [searchListModel, setSearchListModel] = useState(false)
    const [activeTab, setActiveTab] = useState(CHART_TABS.QUOTE)
    const [detailLoading, setDetailLoading] = useState(true)
    const [detailRequestFailed, setDetailRequestFailed] = useState(false)
    const [extInfo, setExtInfo] = useState(null)
    const [extLoading, setExtLoading] = useState(false)
    const [cryptoProductDetail, setCryptoProductDetail] = useState(null)
    const [refreshNonce, setRefreshNonce] = useState(0)
    const [retryingError, setRetryingError] = useState(false)
    const [tabLayouts, setTabLayouts] = useState({})
    const [tabViewportWidth, setTabViewportWidth] = useState(0)
    const [tabContentWidth, setTabContentWidth] = useState(0)
    const tabTranslateX = useSharedValue(0)
    const hasTabPositionInitializedRef = useRef(false)
    const chartHeight = useMemo(
        () => Math.round(windowHeight * CHART_HEIGHT_SCREEN_RATIO),
        [windowHeight],
    )
    const bottomActionMarginBottom = useMemo(
        () => Math.max(insets.bottom, proportionalVerticalScale(12)),
        [insets.bottom],
    )
    const canTrade = Number(currentUS?.tradeStatus) === 1

    // 数字货币现货：实时数据走新的 spot WS（ticker），不再使用老行情 socket
    const market = useSpotTicker(currentUS?.symbol)
    const { maskQuoteForOpening, openingContentVisible, onOpeningContentVisibleChange } =
        useOpeningQuoteMask(routeSymbol, currentUS, detailInfo)

    useEffect(() => {
        if (!routeSymbol) return
        setCurrentUS((prev) => {
            const prevSymbol = normalizeRwaChartSymbol(prev?.symbol)
            if (prevSymbol === routeSymbol) return prev
            return { symbol: routeSymbol }
        })
    }, [routeSymbol])

    const animateActiveTabIntoView = useCallback(
        (tabKey, animated = true) => {
            const layout = tabLayouts[tabKey]
            if (!layout || !tabViewportWidth || !tabContentWidth) return

            const centerOffset = layout.x + layout.width / 2 - tabViewportWidth / 2
            const maxOffset = Math.max(tabContentWidth - tabViewportWidth, 0)
            const nextOffset = -Math.min(Math.max(centerOffset, 0), maxOffset)

            if (!animated) {
                tabTranslateX.value = nextOffset
                return
            }

            tabTranslateX.value = withTiming(nextOffset, {
                duration: 320,
                easing: Easing.bezier(0.22, 1, 0.36, 1),
            })
        },
        [tabContentWidth, tabLayouts, tabTranslateX, tabViewportWidth],
    )

    const animatedTabContentStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: tabTranslateX.value }],
    }))

    useEffect(() => {
        if (!tabLayouts[activeTab] || !tabViewportWidth || !tabContentWidth) return

        if (hasTabPositionInitializedRef.current) return

        requestAnimationFrame(() => {
            animateActiveTabIntoView(activeTab, false)
            hasTabPositionInitializedRef.current = true
        })
    }, [activeTab, tabLayouts, tabViewportWidth, tabContentWidth, animateActiveTabIntoView])

    useEffect(() => {
        if (!hasTabPositionInitializedRef.current) return
        if (!tabLayouts[activeTab] || !tabViewportWidth || !tabContentWidth) return

        requestAnimationFrame(() => {
            animateActiveTabIntoView(activeTab, true)
        })
    }, [activeTab, animateActiveTabIntoView])

    const searchListModelOpen = useCallback(() => {
        setSearchListModel(true)
    }, [])
    const searchListModelClose = useCallback(() => {
        setSearchListModel(false)
    }, [])

    useEffect(() => {
        if (!isFocused) return
        const openSearch = () => searchListModelOpen()
        emitter.on('OPEN_RWA_SEARCH', openSearch)
        return () => {
            emitter.off('OPEN_RWA_SEARCH', openSearch)
        }
    }, [searchListModelOpen, isFocused])

    useEffect(() => {
        let cancelled = false

        const fetchCurrentStock = async () => {
            setDetailLoading(true)
            setDetailRequestFailed(false)

            try {
                let baseData = {}
                let symbol = routeSymbol
                const canUseNavPreview =
                    symbol &&
                    detailInfo &&
                    typeof detailInfo === 'object' &&
                    Object.keys(detailInfo).length > 1 &&
                    normalizeRwaChartSymbol(detailInfo.symbol) === symbol

                if (canUseNavPreview) {
                    baseData = { ...detailInfo, symbol }
                    if (!cancelled) {
                        setCurrentUS(baseData)
                    }
                }
                if (!symbol) {
                    const listRes = await queryUsStocksList({
                        page: 1,
                        pageSize: 2,
                    })
                    const fallbackStock = listRes?.data?.data?.[0]

                    if (fallbackStock) {
                        baseData = fallbackStock
                        symbol = fallbackStock.symbol
                        if (!cancelled) {
                            setCurrentUS(fallbackStock)
                        }
                    } else if (!cancelled) {
                        setCurrentUS({ symbol: 'AAPL' })
                        symbol = 'AAPL'
                    }
                }

                if (!symbol) return

                const detailRes = await queryUsStocksDetail(symbol, { lang: i18n.language })
                if (detailRes?.extra?.code == 0) {
                    setDetailRequestFailed(false)
                    setCurrentUS((prev) => ({
                        ...(prev?.symbol === symbol ? prev : {}),
                        ...baseData,
                        ...detailRes.data,
                    }))
                } else {
                    setDetailRequestFailed(true)
                }
            } catch (error) {
                console.error('Error fetching stock details:', error)
                setDetailRequestFailed(true)
            } finally {
                setDetailLoading(false)
            }
        }

        fetchCurrentStock()
        return () => {
            cancelled = true
        }
    }, [routeSymbol, i18n.language, refreshNonce])

    useEffect(() => {
        let cancelled = false
        const sym = currentUS?.symbol
        if (!sym) return undefined

        setExtInfo(null)
        setExtLoading(true)

        queryStockExtInfo({ symbol: sym })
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
                    console.error('Error fetching stock ext info:', error)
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
    }, [currentUS?.symbol, i18n.language, refreshNonce])

    useEffect(() => {
        let cancelled = false
        const sym = currentUS?.symbol
        if (!sym) return undefined

        setCryptoProductDetail(null)

        queryUsCryptoProductDetail(sym)
            .then((res) => {
                if (cancelled) return
                if (res?.extra?.code === 0 || res?.code === 0) {
                    setCryptoProductDetail(res?.data ?? null)
                } else {
                    setCryptoProductDetail(null)
                }
            })
            .catch((error) => {
                if (!cancelled) {
                    console.warn('[CryptoSpotChartDetails] fetchCryptoProductDetail error:', error)
                }
            })

        return () => {
            cancelled = true
        }
    }, [currentUS?.symbol, refreshNonce])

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

    const renderActiveTabPanel = () => {
        if (activeTab === CHART_TABS.QUOTE) {
            return (
                <View style={styles.tabPanel}>
                    <ScrollView
                        style={styles.quoteScrollView}
                        contentContainerStyle={styles.quoteScrollContent}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        removeClippedSubviews={false}
                    >
                        <TradeQuoteStatsPanel
                            activeMode="cryptoSpot"
                            stockDetail={currentUS}
                            extInfo={extInfo}
                            market={market}
                            precision={currentUS?.pricePrecision}
                            // HTTP 详情未完成前保持骨架，避免 WS/预览价先闪再按精度重绘
                            httpQuoteReady={!detailLoading && !detailRequestFailed}
                            maskQuoteForOpening={maskQuoteForOpening}
                        />
                        <View
                            style={[
                                styles.chartContainer,
                                {
                                    height: chartHeight,
                                    minHeight: chartHeight,
                                },
                            ]}
                        >
                            <OpeningCountdownPanel
                                mode="cryptoSpot"
                                source={currentUS}
                                openTime={
                                    currentUS?.open_time ??
                                    currentUS?.openTime ??
                                    detailInfo?.open_time ??
                                    detailInfo?.openTime
                                }
                                openStatus={
                                    currentUS?.open_status ??
                                    currentUS?.openStatus ??
                                    detailInfo?.open_status ??
                                    detailInfo?.openStatus
                                }
                                ticker={market}
                                tickerPrice={market?.latestPrice}
                                symbol={currentUS?.symbol}
                                icons={currentUS?.icons}
                                product={currentUS?.product ?? 5}
                                onContentVisibleChange={onOpeningContentVisibleChange}
                            >
                                <KLinePage
                                    key={`${normalizeRwaChartSymbol(currentUS?.symbol)}-5`}
                                    useNewKlineApi={true}
                                    symbol={currentUS?.symbol}
                                    type={5}
                                    pricePrecision={currentUS?.pricePrecision}
                                />
                            </OpeningCountdownPanel>
                            <View
                                pointerEvents="auto"
                                accessibilityElementsHidden
                                importantForAccessibility="no-hide-descendants"
                                style={styles.edgeBackGestureArea}
                            />
                        </View>
                        {openingContentVisible ? (
                            <ChartMarketPanel
                                source="cryptoSpot"
                                symbol={currentUS?.symbol}
                                quoteUnit="USDT"
                                pricePrecision={Number(currentUS?.pricePrecision ?? 2)}
                                basePrice={market?.latestPrice}
                            />
                        ) : null}
                    </ScrollView>
                    <AppButton
                        style={[styles.bottomAction, { marginBottom: bottomActionMarginBottom }]}
                        textStyle={styles.authButtonText}
                        textClassName=""
                        disabled={!canTrade}
                        onPress={() => {
                            if (!canTrade || !currentUS?.symbol) return
                            navigation.navigateToBottomTab('ContractPage', {
                                mode: 'cryptoSpot',
                                symbol: currentUS.symbol,
                                ...pickOpeningRouteParams({
                                    ...(detailInfo || {}),
                                    ...(currentUS || {}),
                                }),
                            })
                        }}
                        type="contrast"
                    >
                        {canTrade
                            ? t('commonall_enterfield_btn_trade')
                            : t('spot_crypto_not_yet_listed')}
                    </AppButton>
                </View>
            )
        }

        if (activeTab === CHART_TABS.OVERVIEW) {
            return (
                <TradeContractOverviewTab
                    symbol={currentUS?.symbol}
                    activeMode="cryptoSpot"
                    contractDetail={currentUS}
                    cryptoProductDetail={cryptoProductDetail}
                />
            )
        }

        if (activeTab === CHART_TABS.NEWS) {
            return (
                <View style={styles.tabPanel}>
                    <NewsTab currentUS={currentUS} />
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
                        style={[styles.noDataText, { color: colors.subtleText }]}
                        fontFamily="regular"
                    >
                        {t('common_no_related_data')}
                    </AppText>
                </View>
            </View>
        )
    }

    const hasRenderableCurrentUS = useMemo(() => {
        if (!currentUS || typeof currentUS !== 'object') return false

        return Object.keys(currentUS).some(
            (key) => key !== 'symbol' && currentUS[key] !== undefined && currentUS[key] !== null,
        )
    }, [currentUS])

    const showLoadErrorState = detailRequestFailed && !detailLoading

    return (
        <SafeAreaView
            edges={['top']}
            className="flex-1"
            style={[styles.safeArea, { backgroundColor: colors.background }]}
        >
            <StatusBar style={isDarkTheme ? 'light' : 'dark'} translucent={true} />
            <DetailHeader
                currentUS={currentUS}
                showChartButton={false}
                forceContractDialogDark={isDarkTheme}
                forceFavoriteDark={isDarkTheme}
                isLoading={detailLoading}
                favoriteType={5}
            />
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
                        type="gray"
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
                            // styles.tabScrollContainer,
                            {
                                borderBottomWidth: StyleSheet.hairlineWidth,
                                borderBottomColor: colors.borderLine,
                            },
                        ]}
                    >
                        <View
                            style={styles.tabViewport}
                            onLayout={(event) => {
                                setTabViewportWidth(event.nativeEvent.layout.width)
                            }}
                        >
                            <Animated.View style={[styles.tabContent, animatedTabContentStyle]}>
                                <View
                                    style={styles.tabRow}
                                    onLayout={(event) => {
                                        setTabContentWidth(event.nativeEvent.layout.width)
                                    }}
                                >
                                    {TAB_LIST.map((tab, index) => (
                                        <Pressable
                                            key={tab.key}
                                            onPress={() => setActiveTab(tab.key)}
                                            onLayout={(event) => {
                                                const { x, width } = event.nativeEvent.layout
                                                setTabLayouts((prev) => ({
                                                    ...prev,
                                                    [tab.key]: { x, width },
                                                }))
                                            }}
                                            style={[
                                                styles.tabItem,
                                                index < TAB_LIST.length - 1 &&
                                                    styles.tabItemSpacing,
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
                                                        {
                                                            backgroundColor: colors.text,
                                                        },
                                                    ]}
                                                />
                                            ) : null}
                                        </Pressable>
                                    ))}
                                </View>
                            </Animated.View>
                        </View>
                    </View>
                    {renderActiveTabPanel()}
                </>
            )}

            <Actionsheet
                isOpen={searchListModel}
                snapPoints={[80]}
                onClose={() => searchListModelClose()}
            >
                <ActionsheetBackdrop className="bg-[#000000]" />
                <ActionsheetContent
                    className="border-0"
                    style={{ backgroundColor: colors.background }}
                >
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator
                            style={[styles.dragIndicator, { backgroundColor: colors.text }]}
                        />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="items-center justify-between w-full">
                            <AppText
                                className="font-[500]"
                                style={[styles.sheetTitle, { color: colors.text }]}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                RWA
                            </AppText>
                        </HStack>
                        <Separator />
                        <SearchStonksList
                            navigation={navigation}
                            close={searchListModelClose}
                            detailsRouteName="Stonks100ChartDetailsV2"
                            useReplace
                        />
                    </View>
                </ActionsheetContent>
            </Actionsheet>
        </SafeAreaView>
    )
}

export default Stonks100ChartDetails
