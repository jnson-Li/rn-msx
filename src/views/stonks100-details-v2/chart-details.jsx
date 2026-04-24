import { View, StyleSheet, Pressable } from 'react-native'
import { useState, useEffect, useCallback, useRef } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { queryUsStocksDetail, queryUsStocksList } from '@/api/us-trade.js'
import DetailHeader from './components/DetailHeader'
import { KLinePage } from '../KLine'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
import AppButton from '@/components/AppButton'
import { useNavigation, useIsFocused, StackActions } from '@react-navigation/native'
import { emitter } from '@/utils/bus'
import { HStack, VStack } from '@/components/ui'
import { formatNumber, truncateDecimals } from '@/utils/utils.js'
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
import { useDispatch } from 'react-redux'
import { setStonk100ListStore } from '@/store/slices/dealslices'
import AppText from '@/components/AppText'
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated'

const scaleUpFont = (size) => proportionalFontScale(size)

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        paddingTop: proportionalVerticalScale(16),
    },
    chartContainer: {
        flex: 1,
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
        width: proportionalScale(28),
        height: proportionalVerticalScale(3),
        borderRadius: proportionalScale(2),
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
    },
    tickerPrice: {
        fontSize: proportionalFontScale(28),
        lineHeight: proportionalFontScale(36),
    },
    tickerSubRow: {
        gap: proportionalScale(8),
        marginTop: proportionalVerticalScale(2),
    },
    tickerSubText: {
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalFontScale(18),
        fontWeight: '500',
    },
    tickerRight: {
        flex: 1,
        gap: proportionalVerticalScale(4),
    },
    tickerRow: {
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    tickerLabel: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalFontScale(16),
    },
    tickerValue: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalFontScale(16),
        fontWeight: '500',
        textAlign: 'right',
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
const isKlineMessageForSymbol = (message, symbol) => {
    const targetSymbol = normalizeSymbol(symbol)
    const messageSymbol = String(message?.symbol || '')

    if (!targetSymbol || !messageSymbol) return false

    return (
        messageSymbol.includes(`_${targetSymbol}_`) ||
        normalizeSymbol(messageSymbol) === targetSymbol ||
        messageSymbol.includes(targetSymbol)
    )
}

const Stonks100ChartDetails = ({ route }) => {
    const detailInfo = route?.params?.params || route?.params || {}
    const { i18n, t } = useTranslation()
    const [currentUS, setCurrentUS] = useState(() =>
        detailInfo && typeof detailInfo === 'object' ? detailInfo : {},
    )
    const navigation = useNavigation()
    const isFocused = useIsFocused()
    const [searchListModel, setSearchListModel] = useState(false)
    const [activeTab, setActiveTab] = useState(CHART_TABS.QUOTE)
    const [tickerData, setTickerData] = useState({})
    const [detailLoading, setDetailLoading] = useState(true)
    const [tabLayouts, setTabLayouts] = useState({})
    const [tabViewportWidth, setTabViewportWidth] = useState(0)
    const [tabContentWidth, setTabContentWidth] = useState(0)
    const tickerRef = useRef({})
    const tabTranslateX = useSharedValue(0)
    const hasTabPositionInitializedRef = useRef(false)
    const dispatch = useDispatch()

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
            if (!message || !isKlineMessageForSymbol(message, currentUS?.symbol)) return

            const next = { ...tickerRef.current }
            if (message.close !== undefined) next.close = message.close
            if (message.high !== undefined) next.high = message.high
            if (message.low !== undefined) next.low = message.low
            if (message.volume !== undefined) next.volume = message.volume
            if (message.change_prec !== undefined) next.change_prec = message.change_prec
            if (message.change !== undefined) next.change = message.change

            const hasChanged =
                next.close !== tickerRef.current.close ||
                next.high !== tickerRef.current.high ||
                next.low !== tickerRef.current.low ||
                next.volume !== tickerRef.current.volume ||
                next.change_prec !== tickerRef.current.change_prec ||
                next.change !== tickerRef.current.change

            if (!hasChanged) return

            tickerRef.current = next
            setTickerData(next)
        }
        emitter.on('kline', onKline)
        return () => emitter.off('kline', onKline)
    }, [currentUS?.symbol])

    useEffect(() => {
        tickerRef.current = {}
        setTickerData({})
    }, [currentUS?.symbol])

    const displayPrice = tickerData.close
    const displayChangePrec = tickerData.change_prec ?? currentUS?.todaysChangePerc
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

    const warmStonksListCache = useCallback(async () => {
        try {
            const res = await queryUsStocksList({
                page: 1,
                pageSize: 500,
            })
            dispatch(setStonk100ListStore(res?.data?.data ?? []))
        } catch (error) {
            console.error('Error warming stonks list cache:', error)
        }
    }, [dispatch])

    useEffect(() => {
        let cancelled = false

        const fetchCurrentStock = async () => {
            setDetailLoading(true)

            try {
                let baseData = {}
                let symbol = detailInfo?.symbol

                if (
                    detailInfo &&
                    typeof detailInfo === 'object' &&
                    Object.keys(detailInfo).length > 1
                ) {
                    baseData = detailInfo
                    if (!cancelled) {
                        setCurrentUS(detailInfo)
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
        warmStonksListCache()

        return () => {
            cancelled = true
        }
    }, [detailInfo?.symbol, i18n.language, warmStonksListCache])

    const renderActiveTabPanel = () => {
        if (activeTab === CHART_TABS.QUOTE) {
            return (
                <View style={styles.tabPanel}>
                    <>
                        <View style={styles.tickerContainer} className="items-start">
                            <VStack style={styles.tickerLeft}>
                                <AppText
                                    className="text-[--color-text] font-[500]"
                                    style={styles.tickerPrice}
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    {displayPrice ?? '--'}
                                </AppText>
                                <HStack style={styles.tickerSubRow}>
                                    <AppText
                                        className="text-[--color-text-subtle]"
                                        style={styles.tickerSubText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        ≈${displayPrice ? truncateDecimals(displayPrice, 2) : '--'}
                                    </AppText>
                                    {displayChangePrec !== undefined && (
                                        <AppText
                                            className={
                                                isNegative
                                                    ? 'text-[--color-text-down]'
                                                    : 'text-[--color-text-up]'
                                            }
                                            style={styles.tickerSubText}
                                            fontFamily="medium"
                                            useFontForAllLanguages
                                        >
                                            {Number(displayChangePrec) > 0 ? '+' : ''}
                                            {truncateDecimals(displayChangePrec, 2)}%
                                        </AppText>
                                    )}
                                </HStack>
                            </VStack>
                            <VStack style={styles.tickerRight}>
                                <HStack style={styles.tickerRow}>
                                    <AppText
                                        className="text-[--color-text-subtle]"
                                        style={styles.tickerLabel}
                                        fontFamily="regular"
                                        useFontForAllLanguages
                                    >
                                        {t('stonks_24h_high')}
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.tickerValue}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        ${tickerData.high ?? '--'}
                                    </AppText>
                                </HStack>
                                <HStack style={styles.tickerRow}>
                                    <AppText
                                        className="text-[--color-text-subtle]"
                                        style={styles.tickerLabel}
                                        fontFamily="regular"
                                        useFontForAllLanguages
                                    >
                                        {t('stonks_24h_low')}
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.tickerValue}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        ${tickerData.low ?? '--'}
                                    </AppText>
                                </HStack>
                                <HStack style={styles.tickerRow}>
                                    <AppText
                                        className="text-[--color-text-subtle]"
                                        style={styles.tickerLabel}
                                        fontFamily="regular"
                                        useFontForAllLanguages
                                    >
                                        {t('stonks_24h_vol')} (
                                        {currentUS?.symbol ? `${currentUS.symbol}.M` : '--'})
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.tickerValue}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {tickerData.volume
                                            ? `$${formatNumber(tickerData.volume)}`
                                            : '--'}
                                    </AppText>
                                </HStack>
                                <HStack style={styles.tickerRow}>
                                    <AppText
                                        className="text-[--color-text-subtle]"
                                        style={styles.tickerLabel}
                                        fontFamily="regular"
                                        useFontForAllLanguages
                                    >
                                        {t('stonks_24h_turnover')} (USDT)
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.tickerValue}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {currentUS?.volume ? formatNumber(currentUS.volume) : '--'}
                                    </AppText>
                                </HStack>
                            </VStack>
                        </View>
                        <View style={styles.chartContainer}>
                            <KLinePage symbol={currentUS?.symbol} type={1} />
                        </View>
                        <AppButton
                            style={styles.authButton}
                            textStyle={styles.authButtonText}
                            textClassName=""
                            onPress={() => {
                                if (!currentUS?.symbol) return
                                const navState = navigation.getState?.()
                                const routes = navState?.routes || []
                                for (let i = routes.length - 2; i >= 0; i--) {
                                    const r = routes[i]
                                    if (
                                        r?.name === 'Stonks100DetailsV2' &&
                                        (r?.params?.symbol === currentUS.symbol ||
                                            r?.params?.detailInfo?.symbol === currentUS.symbol)
                                    ) {
                                        navigation.dispatch(StackActions.pop(routes.length - 1 - i))
                                        return
                                    }
                                }
                                navigation.navigate('Stonks100DetailsV2', currentUS)
                            }}
                            type="green"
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
                        loading={detailLoading}
                    />
                </View>
            )
        }

        return (
            <View style={styles.tabPanel}>
                <View
                    style={styles.emptyStateWrap}
                    className="flex-col justify-center items-center"
                >
                    <NoDataIcon size={108} fill={''} />
                    <AppText
                        className="text-[12px] font-[400] text-center text-[--color-text] mt-[20px]"
                        style={styles.noDataText}
                        fontFamily="regular"
                    >
                        {t('colisting_list_text_nodata')}
                    </AppText>
                </View>
            </View>
        )
    }

    return (
        <SafeAreaView
            edges={['top', 'bottom']}
            className="flex-1 bg-[--bg-color]"
            style={styles.safeArea}
        >
            <DetailHeader currentUS={currentUS} showChartButton={false} />
            <View
                style={styles.tabScrollContainer}
                className="border-b border-[--color-border-line]"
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
                                        className={
                                            activeTab === tab.key
                                                ? 'text-[--color-text]'
                                                : 'text-[--color-text-subtle]'
                                        }
                                        style={styles.tabText}
                                        fontFamily="medium"
                                    >
                                        {t(tab.labelKey)}
                                    </AppText>
                                    {activeTab === tab.key ? (
                                        <View
                                            style={styles.tabActiveDash}
                                            className="bg-[--color-text]"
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
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator
                            className="bg-[--color-text]"
                            style={styles.dragIndicator}
                        />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="justify-between items-center w-full">
                            <AppText
                                className="text-[--color-text] font-[500]"
                                style={styles.sheetTitle}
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
