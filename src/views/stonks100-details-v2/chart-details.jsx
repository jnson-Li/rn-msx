import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native'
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
import { useNavigation, useIsFocused } from '@react-navigation/native'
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

const scaleUpFont = (size) => proportionalFontScale(size)
const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        paddingTop: proportionalVerticalScale(16),
    },
    chartContainer: {
        flex: 1,
    },
    tabScrollContainer: {
        marginBottom: proportionalVerticalScale(16),
    },
    tabRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(24),
        paddingHorizontal: proportionalScale(16),
    },
    tabItem: {
        position: 'relative',
        paddingTop: proportionalVerticalScale(12),
        paddingBottom: proportionalVerticalScale(12),
        alignItems: 'center',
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
        fontSize: proportionalFontScale(14),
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

const Stonks100ChartDetails = ({ route }) => {
    const detailInfo = route?.params?.params || route?.params || {}
    const { i18n, t } = useTranslation()
    const [currentUS, setCurrentUS] = useState({})
    const navigation = useNavigation()
    const isFocused = useIsFocused()
    const [searchListModel, setSearchListModel] = useState(false)
    const [activeTab, setActiveTab] = useState(CHART_TABS.QUOTE)
    const [tickerData, setTickerData] = useState({})
    const tickerRef = useRef({})
    const dispatch = useDispatch()

    useEffect(() => {
        const onKline = (message) => {
            if (!message) return
            const next = { ...tickerRef.current }
            if (message.close !== undefined) next.close = message.close
            if (message.high !== undefined) next.high = message.high
            if (message.low !== undefined) next.low = message.low
            if (message.volume !== undefined) next.volume = message.volume
            if (message.change_prec !== undefined) next.change_prec = message.change_prec
            if (message.change !== undefined) next.change = message.change
            tickerRef.current = next
            setTickerData(next)
        }
        emitter.on('kline', onKline)
        return () => emitter.off('kline', onKline)
    }, [])

    useEffect(() => {
        tickerRef.current = {}
        setTickerData({})
    }, [currentUS?.symbol])

    const displayPrice = tickerData.close ?? currentUS?.price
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

    const getStockDetail = async () => {
        try {
            const res = await queryUsStocksDetail(detailInfo.symbol, { lang: i18n.language })
            if (res.extra.code == 0) {
                setCurrentUS(res.data)
                return true
            }
            return false
        } catch (error) {
            console.error('Error fetching stock details:', error)
            return false
        }
    }

    const getStock = async () => {
        queryUsStocksList({
            page: 1,
            pageSize: 2,
        }).then((res) => {
            if (res.data.data) {
                setCurrentUS(res.data.data[0])
            } else {
                setCurrentUS({ symbol: 'AAPL' })
            }
        })
    }

    const fetchData = async () => {
        if (detailInfo && typeof detailInfo === 'object') {
            if (Object.keys(detailInfo)?.length > 1) {
                setCurrentUS(detailInfo)
                return
            }

            if (Object.keys(detailInfo)?.length === 1 && detailInfo.symbol) {
                const res = await getStockDetail()
                if (res) return
            }
        }

        await getStock()
    }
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
        fetchData()
        warmStonksListCache()
    }, [detailInfo?.symbol, i18n.language])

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
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.tabRow}
                >
                    {TAB_LIST.map((tab) => (
                        <Pressable
                            key={tab.key}
                            onPress={() => setActiveTab(tab.key)}
                            style={styles.tabItem}
                        >
                            <Text
                                className={
                                    activeTab === tab.key
                                        ? 'text-[--color-text]'
                                        : 'text-[--color-text-subtle]'
                                }
                                style={styles.tabText}
                            >
                                {t(tab.labelKey)}
                            </Text>
                            {activeTab === tab.key ? (
                                <View style={styles.tabActiveDash} className="bg-[--color-text]" />
                            ) : null}
                        </Pressable>
                    ))}
                </ScrollView>
            </View>
            {activeTab === CHART_TABS.QUOTE ? (
                <>
                    <View style={styles.tickerContainer} className="items-start">
                        <VStack style={styles.tickerLeft}>
                            <Text
                                className="text-[--color-text] font-[700]"
                                style={styles.tickerPrice}
                            >
                                {displayPrice ?? '--'}
                            </Text>
                            <HStack style={styles.tickerSubRow}>
                                <Text
                                    className="text-[--color-text-subtle]"
                                    style={styles.tickerSubText}
                                >
                                    ≈${displayPrice ? truncateDecimals(displayPrice, 2) : '--'}
                                </Text>
                                {displayChangePrec !== undefined && (
                                    <Text
                                        className={
                                            isNegative
                                                ? 'text-[--color-text-down]'
                                                : 'text-[--color-text-up]'
                                        }
                                        style={styles.tickerSubText}
                                    >
                                        {Number(displayChangePrec) > 0 ? '+' : ''}
                                        {truncateDecimals(displayChangePrec, 2)}%
                                    </Text>
                                )}
                            </HStack>
                        </VStack>
                        <VStack style={styles.tickerRight}>
                            <HStack style={styles.tickerRow}>
                                <Text
                                    className="text-[--color-text-subtle]"
                                    style={styles.tickerLabel}
                                >
                                    {t('stonks_24h_high')}
                                </Text>
                                <Text className="text-[--color-text]" style={styles.tickerValue}>
                                    ${tickerData.high ?? '--'}
                                </Text>
                            </HStack>
                            <HStack style={styles.tickerRow}>
                                <Text
                                    className="text-[--color-text-subtle]"
                                    style={styles.tickerLabel}
                                >
                                    {t('stonks_24h_low')}
                                </Text>
                                <Text className="text-[--color-text]" style={styles.tickerValue}>
                                    ${tickerData.low ?? '--'}
                                </Text>
                            </HStack>
                            <HStack style={styles.tickerRow}>
                                <Text
                                    className="text-[--color-text-subtle]"
                                    style={styles.tickerLabel}
                                >
                                    {t('stonks_24h_vol')} (
                                    {currentUS?.symbol ? `${currentUS.symbol}.M` : '--'})
                                </Text>
                                <Text className="text-[--color-text]" style={styles.tickerValue}>
                                    {tickerData.volume
                                        ? `$${formatNumber(tickerData.volume)}`
                                        : '--'}
                                </Text>
                            </HStack>
                            <HStack style={styles.tickerRow}>
                                <Text
                                    className="text-[--color-text-subtle]"
                                    style={styles.tickerLabel}
                                >
                                    {t('stonks_24h_turnover')} (USDT)
                                </Text>
                                <Text className="text-[--color-text]" style={styles.tickerValue}>
                                    {currentUS?.volume ? formatNumber(currentUS.volume) : '--'}
                                </Text>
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
                            navigation.navigate('Stonks100DetailsV2', currentUS)
                        }}
                        type="green"
                    >
                        {t('commonall_enterfield_btn_trade')}
                    </AppButton>
                </>
            ) : activeTab === CHART_TABS.OVERVIEW ? (
                <OverviewTab symbol={currentUS?.symbol} currentUS={currentUS} />
            ) : (
                <View
                    style={styles.emptyStateWrap}
                    className="flex-col items-center justify-center"
                >
                    <NoDataIcon size={108} fill={''} />
                    <Text
                        className="text-[12px] font-[400] text-center text-[--color-text] mt-[20px]"
                        style={styles.noDataText}
                    >
                        {t('colisting_list_text_nodata')}
                    </Text>
                </View>
            )}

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
                        <HStack className="items-center justify-between w-full">
                            <Text
                                className="text-[--color-text] font-[500]"
                                style={styles.sheetTitle}
                            >
                                RWA
                            </Text>
                        </HStack>
                        <Separator />
                        <SearchStonksList
                            navigation={navigation}
                            close={searchListModelClose}
                            detailsRouteName="Stonks100ChartDetailsV2"
                        />
                    </View>
                </ActionsheetContent>
            </Actionsheet>
        </SafeAreaView>
    )
}

export default Stonks100ChartDetails
