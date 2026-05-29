import { View, StyleSheet, Pressable } from 'react-native'
import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { useTranslation } from 'react-i18next'
import { queryUsStocksDetail, queryUsStocksList, queryStockExtInfo } from '@/api/us-trade.js'
import { normalizeRwaChartSymbol } from '@/utils/rwaSpotChartNav'
import DetailHeader from './components/DetailHeader'
import { KLinePage } from '../KLine'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
import AppButton from '@/components/AppButton'
import { useIsFocused } from '@react-navigation/native'
import navigation from '@/navigation/navigation'
import { emitter } from '@/utils/bus'
import { HStack, VStack } from '@/components/ui'
import { formatNumber, formatNumberWithCommasFixed2, truncateDecimals5 } from '@/utils/utils.js'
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
import OverviewTab from './components/OverviewTab'
import NewsTab from './components/NewsTab'
import FinanceTab from './components/FinanceTab'
import AppText from '@/components/AppText'
import { useSelector } from 'react-redux'
import { vars } from 'nativewind'
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated'
import { getPriceColorModeConfig } from '@/utils/priceColorMode'

const getFixedDarkTheme = (priceColorConfig = {}) =>
    vars({
        '--bg-color': '#000000',
        '--color-text': '#ffffff',
        '--color-text-subtle': 'rgba(255, 255, 255, 0.5)',
        '--color-text-up': priceColorConfig.upColor || '#00C805',
        '--color-text-down': priceColorConfig.downColor || '#FF5000',
        '--color-text-green-deep': '#bcff2f',
        '--color-background-primary100': '#333333',
        '--color-border-line': 'rgba(255, 255, 255, 0.12)',
        '--color-text-weak': 'rgba(255, 255, 255, 0.7)',
    })

const getFixedDarkColors = (priceColorConfig = {}) => ({
    background: '#000000',
    text: '#ffffff',
    subtleText: 'rgba(255, 255, 255, 0.5)',
    upText: priceColorConfig.upColor || '#00C805',
    downText: priceColorConfig.downColor || '#FF5000',
    borderLine: 'rgba(255, 255, 255, 0.12)',
})

const scaleUpFont = (size) => proportionalFontScale(size)
const EDGE_BACK_GESTURE_WIDTH = 28

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        paddingTop: proportionalVerticalScale(16),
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
        paddingHorizontal: proportionalScale(16),
        alignSelf: 'flex-start',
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
        // borderRadius: proportionalScale(2),
    },
    emptyStateWrap: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    authButton: {
        height: proportionalVerticalScale(44),
        marginHorizontal: proportionalVerticalScale(16),
        marginVertical: proportionalVerticalScale(16),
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
    { key: CHART_TABS.NEWS, labelKey: 'stonks_chart_tab_news' },
    { key: CHART_TABS.FINANCE, labelKey: 'stonks_chart_tab_finance' },
    { key: CHART_TABS.REPORT, labelKey: 'stonks_chart_tab_report' },
]
const normalizeSymbol = (value) => String(value || '').replace(/\.M$/i, '')
const normalizePeriod = (value) => (value === 'time' ? '1m' : String(value || ''))
const hasValue = (value) => value !== undefined && value !== null && value !== ''
// const isKlineMessageForSymbol = (message, symbol) => {
//     const targetSymbol = normalizeSymbol(symbol)
//     const messageSymbol = String(message?.symbol || '')

//     if (!targetSymbol || !messageSymbol) return false
//     console.log('[ messageSymbol ] >', messageSymbol, targetSymbol)
//     return (
//         messageSymbol.includes(`_${targetSymbol}_`) ||
//         normalizeSymbol(messageSymbol) === targetSymbol ||
//         messageSymbol.includes(targetSymbol)
//     )
// }

const isKlineMessageForSymbol = (message, symbol) => {
    const targetSymbol = normalizeSymbol(symbol)
    const messageSymbol = String(message?.symbol || '')

    if (!targetSymbol || !messageSymbol) return false

    // 直接等于（兼容 messageSymbol 就是纯 ticker 的情况）
    if (normalizeSymbol(messageSymbol) === targetSymbol) return true

    // 格式 "kline his_sp:NVDA:15m" — symbol 夹在两个冒号之间
    return (
        messageSymbol.includes(`:${targetSymbol}:`) || messageSymbol.includes(`_${targetSymbol}_`)
    )
}

const isKlineMessageForSymbolAndPeriod = (message, symbol, period) => {
    if (!isKlineMessageForSymbol(message, symbol)) return false

    const targetPeriod = normalizePeriod(period)
    const messageSymbol = String(message?.symbol || '')

    if (!targetPeriod) return true

    return messageSymbol.includes(`_${targetPeriod}`) || messageSymbol.includes(`:${targetPeriod}`)
}

const Stonks100ChartDetails = ({ route }) => {
    const detailInfo = route?.params?.params || route?.params || {}
    const routeSymbol = normalizeRwaChartSymbol(detailInfo?.symbol)
    // console.log('[ Stonks100ChartDetails ] >', detailInfo)
    const { i18n, t } = useTranslation()
    const { period, priceColorMode } = useSelector((state) => state.user)
    const fixedDarkPriceColorConfig = useMemo(
        () => getPriceColorModeConfig(priceColorMode, 'dark'),
        [priceColorMode],
    )
    const fixedDarkTheme = useMemo(
        () => getFixedDarkTheme(fixedDarkPriceColorConfig),
        [fixedDarkPriceColorConfig],
    )
    const fixedDarkColors = useMemo(
        () => getFixedDarkColors(fixedDarkPriceColorConfig),
        [fixedDarkPriceColorConfig],
    )
    const [currentUS, setCurrentUS] = useState(() =>
        detailInfo && typeof detailInfo === 'object' ? detailInfo : {},
    )
    // const navigation = useNavigation()
    const isFocused = useIsFocused()
    const [searchListModel, setSearchListModel] = useState(false)
    const [activeTab, setActiveTab] = useState(CHART_TABS.QUOTE)
    const [tickerData, setTickerData] = useState({})
    const [detailLoading, setDetailLoading] = useState(true)
    const [extInfo, setExtInfo] = useState(null)
    const [extLoading, setExtLoading] = useState(false)
    const [tabLayouts, setTabLayouts] = useState({})
    const [tabViewportWidth, setTabViewportWidth] = useState(0)
    const [tabContentWidth, setTabContentWidth] = useState(0)
    const tickerRef = useRef({})
    const tabTranslateX = useSharedValue(0)
    const hasTabPositionInitializedRef = useRef(false)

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

    useEffect(() => {
        const onKline = (message) => {
            // console.log('[ message ] >', message)
            if (!isFocused || !message || !isKlineMessageForSymbol(message, currentUS?.symbol))
                return

            const next = { ...tickerRef.current }
            if (message.tickerPrice !== undefined) next.tickerPrice = message.tickerPrice
            if (message.high !== undefined) next.high = message.high
            if (message.high24 !== undefined) next.high24 = message.high24
            if (message.low !== undefined) next.low = message.low
            if (message.low24 !== undefined) next.low24 = message.low24
            if (message.volume !== undefined) next.volume = message.volume
            if (message.volume24 !== undefined) next.volume24 = message.volume24
            if (message.change_prec !== undefined) next.change_prec = message.change_prec
            if (message.change !== undefined) next.change = message.change

            const hasChanged =
                next.tickerPrice !== tickerRef.current.tickerPrice ||
                next.high !== tickerRef.current.high ||
                next.high24 !== tickerRef.current.high24 ||
                next.low !== tickerRef.current.low ||
                next.low24 !== tickerRef.current.low24 ||
                next.volume !== tickerRef.current.volume ||
                next.volume24 !== tickerRef.current.volume24 ||
                next.change_prec !== tickerRef.current.change_prec ||
                next.change !== tickerRef.current.change

            if (!hasChanged) return

            tickerRef.current = next

            setTickerData(next)
        }
        emitter.on('kline', onKline)
        return () => emitter.off('kline', onKline)
    }, [currentUS?.symbol, isFocused])

    useEffect(() => {
        tickerRef.current = {}
        setTickerData({})
    }, [currentUS?.symbol])

    const canUseDetailInfoPreview =
        routeSymbol && normalizeRwaChartSymbol(currentUS?.symbol) === routeSymbol

    const displayPrice = hasValue(tickerData.tickerPrice)
        ? tickerData.tickerPrice
        : canUseDetailInfoPreview && hasValue(detailInfo?.price)
          ? detailInfo.price
          : currentUS?.price
    const displayPriceText = formatNumberWithCommasFixed2(displayPrice, '--', 2)
    const displayTurnover = Number(currentUS?.volume) * Number(displayPrice)
    const displayTurnoverText =
        Number.isFinite(displayTurnover) && displayTurnover > 0
            ? formatNumber(displayTurnover)
            : '--'
    const displayHigh24 = hasValue(currentUS?.high)
        ? currentUS.high
        : canUseDetailInfoPreview
          ? detailInfo?.high
          : undefined
    const displayLow24 = hasValue(currentUS?.low)
        ? currentUS.low
        : canUseDetailInfoPreview
          ? detailInfo?.low
          : undefined
    const displayVolume24 = hasValue(currentUS?.volume)
        ? currentUS.volume
        : canUseDetailInfoPreview
          ? detailInfo?.volume
          : undefined
    const displayChangePrec =
        tickerData.change_prec ??
        (canUseDetailInfoPreview ? detailInfo?.todaysChangePerc : undefined) ??
        currentUS?.todaysChangePerc
    const isNegative = Number(displayChangePrec) < 0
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
                console.log('[ detailRes?.extra?.code ] >', detailRes?.data)
                if (!cancelled && detailRes?.extra?.code == 0) {
                    setCurrentUS((prev) => ({
                        ...(prev?.symbol === symbol ? prev : {}),
                        ...baseData,
                        ...detailRes.data,
                    }))
                }
            } catch (error) {
                console.error('Error fetching stock details:', error)
            } finally {
                if (!cancelled) {
                    setDetailLoading(false)
                }
            }
        }

        fetchCurrentStock()
        return () => {
            cancelled = true
        }
    }, [routeSymbol, i18n.language])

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
    }, [currentUS?.symbol, i18n.language])

    const renderActiveTabPanel = () => {
        if (activeTab === CHART_TABS.QUOTE) {
            return (
                <View style={styles.tabPanel}>
                    <>
                        <View style={styles.tickerContainer} className="items-start">
                            <VStack style={styles.tickerLeft}>
                                <AppText
                                    className="font-[500]"
                                    style={[
                                        styles.tickerPrice,
                                        {
                                            color: isNegative
                                                ? fixedDarkColors.downText
                                                : fixedDarkColors.upText,
                                        },
                                    ]}
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    {displayPriceText}
                                </AppText>
                                <HStack style={styles.tickerSubRow}>
                                    <AppText
                                        style={[
                                            styles.tickerSubText,
                                            { color: fixedDarkColors.text },
                                        ]}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        ≈${displayPriceText}
                                    </AppText>
                                    {displayChangePrec !== undefined && (
                                        <AppText
                                            style={[
                                                styles.tickerSubText,
                                                {
                                                    color: isNegative
                                                        ? fixedDarkColors.downText
                                                        : fixedDarkColors.upText,
                                                },
                                            ]}
                                            fontFamily="medium"
                                            useFontForAllLanguages
                                        >
                                            {Number(displayChangePrec) > 0 ? '+' : ''}
                                            {truncateDecimals5(displayChangePrec, 2)}%
                                        </AppText>
                                    )}
                                </HStack>
                            </VStack>
                            <VStack style={styles.tickerRight}>
                                <HStack style={styles.tickerRow}>
                                    <AppText
                                        style={[
                                            styles.tickerLabel,
                                            { color: fixedDarkColors.subtleText },
                                        ]}
                                        fontFamily="regular"
                                        useFontForAllLanguages
                                    >
                                        {t('stonks_24h_high')}
                                    </AppText>
                                    <AppText
                                        style={[
                                            styles.tickerValue,
                                            { color: fixedDarkColors.text },
                                        ]}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        ${formatNumberWithCommasFixed2(displayHigh24, '--')}
                                    </AppText>
                                </HStack>
                                <HStack style={styles.tickerRow}>
                                    <AppText
                                        style={[
                                            styles.tickerLabel,
                                            { color: fixedDarkColors.subtleText },
                                        ]}
                                        fontFamily="regular"
                                        useFontForAllLanguages
                                    >
                                        {t('stonks_24h_low')}
                                    </AppText>
                                    <AppText
                                        style={[
                                            styles.tickerValue,
                                            { color: fixedDarkColors.text },
                                        ]}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        ${formatNumberWithCommasFixed2(displayLow24, '--')}
                                    </AppText>
                                </HStack>
                                <HStack style={styles.tickerRow}>
                                    <AppText
                                        style={[
                                            styles.tickerLabel,
                                            { color: fixedDarkColors.subtleText },
                                        ]}
                                        fontFamily="regular"
                                        useFontForAllLanguages
                                    >
                                        {t('stonks_24h_vol')} (
                                        {currentUS?.symbol ? `${currentUS.symbol}.M` : '--'})
                                    </AppText>
                                    <AppText
                                        style={[
                                            styles.tickerValue,
                                            { color: fixedDarkColors.text },
                                        ]}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {hasValue(displayVolume24)
                                            ? `${formatNumber(displayVolume24)}`
                                            : '--'}
                                    </AppText>
                                </HStack>
                                <HStack style={styles.tickerRow}>
                                    <AppText
                                        style={[
                                            styles.tickerLabel,
                                            { color: fixedDarkColors.subtleText },
                                        ]}
                                        fontFamily="regular"
                                        useFontForAllLanguages
                                    >
                                        {t('stonks_24h_turnover')} (USDT)
                                    </AppText>
                                    <AppText
                                        style={[
                                            styles.tickerValue,
                                            { color: fixedDarkColors.text },
                                        ]}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {displayTurnoverText}
                                    </AppText>
                                </HStack>
                            </VStack>
                        </View>
                        <View style={styles.chartContainer}>
                            <KLinePage symbol={currentUS?.symbol} type={1} />
                            <View
                                pointerEvents="auto"
                                accessibilityElementsHidden
                                importantForAccessibility="no-hide-descendants"
                                style={styles.edgeBackGestureArea}
                            />
                        </View>
                        <AppButton
                            style={styles.authButton}
                            textStyle={styles.authButtonText}
                            textClassName=""
                            onPress={() => {
                                if (!currentUS?.symbol) return
                                navigation.navigateToBottomTab('ContractPage', {
                                    mode: 'spot',
                                    symbol: currentUS.symbol,
                                })
                            }}
                            type="darkdeal"
                        >
                            {t('commonall_enterfield_btn_trade')}
                        </AppButton>
                    </>
                </View>
            )
        }

        if (activeTab === CHART_TABS.OVERVIEW) {
            return (
                <View style={styles.tabPanel}>
                    <OverviewTab
                        symbol={currentUS?.symbol}
                        currentUS={currentUS}
                        extInfo={extInfo}
                        loading={detailLoading}
                        extLoading={extLoading}
                    />
                </View>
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
                    <NoDataIcon size={96} fill={'rgba(255, 255, 255, 0.40)'} />
                    <AppText
                        className="text-[12px] font-[400] text-center mt-[20px]"
                        style={[styles.noDataText, { color: fixedDarkColors.subtleText }]}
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
                fixedDarkTheme,
                styles.safeArea,
                { backgroundColor: fixedDarkColors.background },
            ]}
        >
            <StatusBar style="light" translucent={true} />
            <DetailHeader
                currentUS={currentUS}
                showChartButton={false}
                forceContractDialogDark
                forceFavoriteDark
            />
            <View
                style={[
                    styles.tabScrollContainer,
                    {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: fixedDarkColors.borderLine,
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
                                        index < TAB_LIST.length - 1 && styles.tabItemSpacing,
                                    ]}
                                >
                                    <AppText
                                        style={[
                                            styles.tabText,
                                            {
                                                color:
                                                    activeTab === tab.key
                                                        ? fixedDarkColors.text
                                                        : fixedDarkColors.subtleText,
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
                                                { backgroundColor: fixedDarkColors.text },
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

            <Actionsheet
                isOpen={searchListModel}
                snapPoints={[80]}
                onClose={() => searchListModelClose()}
            >
                <ActionsheetBackdrop className="bg-[#000000]" />
                <ActionsheetContent
                    className="border-0"
                    style={{ backgroundColor: fixedDarkColors.background }}
                >
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator
                            style={[
                                styles.dragIndicator,
                                { backgroundColor: fixedDarkColors.text },
                            ]}
                        />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="items-center justify-between w-full">
                            <AppText
                                className="font-[500]"
                                style={[styles.sheetTitle, { color: fixedDarkColors.text }]}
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
