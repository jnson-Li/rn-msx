import { View, StyleSheet, Pressable, ScrollView } from 'react-native'
import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useNavigation, useRoute } from '@react-navigation/native'
import { stockLimitOrders } from '@/api/us-trade.js'
import { useSelector } from 'react-redux'
import Icon from '@/components/Icon'
import CurrentEntrustment from '@/views/stonks100-details-v2/components/CurrentEntrustment'
import OrderHistory from '@/views/stonks100-details-v2/components/OrderHistory'
import { emitter } from '@/utils/bus'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'
import { useSpotExport } from './hooks/useSpotExport'
import { useContractExport } from './hooks/useContractExport'

import {
    proportionalVerticalScale,
    proportionalFontScale,
    proportionalScale,
} from '@/utils/size-matters'
import HistoryDownload from '@/assets/icon/trade/HistoryDownload'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import ContractCurrentOrdersTab from '@/views/trade/components/contract-history/ContractCurrentOrdersTab'
import ContractHistoryOrdersTab from '@/views/trade/components/contract-history/ContractHistoryOrdersTab'
import ContractPositionHistoryTab from '@/views/trade/components/contract-history/ContractPositionHistoryTab'
import ContractTradeHistoryTab from '@/views/trade/components/contract-history/ContractTradeHistoryTab'
import ContractFundingRateTab from '@/views/trade/components/contract-history/ContractFundingRateTab'
import AssetBillDepositTab from '@/views/trade/components/asset-bill/AssetBillDepositTab'
import AssetBillWithdrawTab from '@/views/trade/components/asset-bill/AssetBillWithdrawTab'
import AssetBillTransferTab from '@/views/trade/components/asset-bill/AssetBillTransferTab'
import InternalTransferRecordList from '@/views/accont/components/InternalTransferRecordList'

const scaleUp = (size) => proportionalScale(size)
const MARKET_TYPE = { SPOT: 'spot', CONTRACT: 'contract', ASSET_BILL: 'asset_bill' }

const SPOT_TABS = {
    CURRENT: 'current',
    HISTORY_ORDER: 'history_order',
    TRADE_HISTORY: 'trade_history',
}

const CONTRACT_TABS = {
    CURRENT_ORDERS: 'current_orders',
    HISTORY_ORDERS: 'history_orders',
    HISTORY_POSITIONS: 'history_positions',
    TRADE_HISTORY: 'trade_history',
    FUNDING_RATE: 'funding_rate',
}

const ASSET_BILL_TABS = {
    DEPOSIT: 'deposit',
    WITHDRAW: 'withdraw',
    INTERNAL_TRANSFER: 'internal_transfer',
    TRANSFER: 'transfer',
}

const ASSET_BILL_TAB_MAP = {
    [ASSET_BILL_TABS.DEPOSIT]: <AssetBillDepositTab />,
    [ASSET_BILL_TABS.WITHDRAW]: <AssetBillWithdrawTab />,
    [ASSET_BILL_TABS.INTERNAL_TRANSFER]: <InternalTransferRecordList />,
    [ASSET_BILL_TABS.TRANSFER]: <AssetBillTransferTab />,
}

// 当前委托内容会按来源过滤（spot 过滤掉 MSX / crypto 只保留 USDT、MSX），其余历史 tab 不受影响
const buildSpotTabMap = (source) => ({
    [SPOT_TABS.CURRENT]: (
        <CurrentEntrustment
            fillContainer
            nestedInScrollView={false}
            removeBottomPadding
            source={source}
        />
    ),
    [SPOT_TABS.HISTORY_ORDER]: <OrderHistory fillContainer removeTopPadding />,
    [SPOT_TABS.TRADE_HISTORY]: <OrderHistory statusFilter={2} fillContainer removeTopPadding />,
})

export default function TradeOrdersPage() {
    const { isLoggedIn } = useSelector((state) => state.user)
    const route = useRoute()
    const initialMarketType = route.params?.marketType ?? MARKET_TYPE.SPOT
    // 来源：all-全部（默认） / spot-现货（过滤掉 MSX） / crypto-加密货币（只保留 USDT、MSX）
    const source = route.params?.source ?? 'all'
    const [marketType, setMarketType] = useState(initialMarketType)
    const [activeTab, setActiveTab] = useState(() => {
        if (initialMarketType === MARKET_TYPE.CONTRACT) return CONTRACT_TABS.CURRENT_ORDERS
        if (initialMarketType === MARKET_TYPE.ASSET_BILL) return ASSET_BILL_TABS.DEPOSIT
        return SPOT_TABS.CURRENT
    })
    const [orderCount, setOrderCount] = useState(0)
    const [contractOrderCount, setContractOrderCount] = useState(0)
    const { i18n, t } = useTranslation()
    const navigation = useNavigation()
    const { requireLogin } = useRequireLogin()
    const [showMarketTypeSheet, setShowMarketTypeSheet] = useState(false)
    const marketTypeSheetRef = useRef(null)
    const downloadSheetRef = useRef(null)
    const tabScrollRef = useRef(null)
    const marketTypeArrowRotate = useSharedValue(0)
    const { downloadLang, setDownloadLang, downloading, handleDownload } = useSpotExport()
    const {
        downloadLang: contractDownloadLang,
        setDownloadLang: setContractDownloadLang,
        downloading: contractDownloading,
        handleDownload: handleContractDownload,
    } = useContractExport()

    useEffect(() => {
        marketTypeArrowRotate.value = withTiming(showMarketTypeSheet ? 180 : 0, {
            duration: 180,
        })
    }, [showMarketTypeSheet, marketTypeArrowRotate])

    const marketTypeArrowAnimatedStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${marketTypeArrowRotate.value}deg` }],
    }))

    const openMarketTypeSheet = useCallback(() => {
        setShowMarketTypeSheet(true)
        marketTypeSheetRef.current?.open()
    }, [])

    const handleMarketTypeSheetChanges = useCallback((visible) => {
        setShowMarketTypeSheet(visible)
    }, [])

    const handleSelectMarketType = useCallback((type) => {
        if (type === 'ipo') {
            marketTypeSheetRef.current?.close()
            navigation.navigate('IpoRecord')
            return
        }
        setMarketType(type)
        if (type === MARKET_TYPE.CONTRACT) {
            setActiveTab(CONTRACT_TABS.CURRENT_ORDERS)
        } else if (type === MARKET_TYPE.ASSET_BILL) {
            setActiveTab(ASSET_BILL_TABS.DEPOSIT)
        } else {
            setActiveTab(SPOT_TABS.CURRENT)
        }
        marketTypeSheetRef.current?.close()
    }, [navigation])

    const fetchOrderCount = useCallback(async () => {
        if (!isLoggedIn) {
            setOrderCount(0)
            return
        }
        try {
            const res = await stockLimitOrders({ symbol: '', userId: 1 })
            if (res?.extra?.code === 0) {
                // 当前委托数量需与按来源过滤后的内容保持一致
                let list = Array.isArray(res.data) ? res.data : []
                if (source === 'spot') {
                    list = list.filter((item) => item?.symbol !== 'MSX')
                } else if (source === 'crypto') {
                    list = list.filter((item) => item?.symbol === 'USDT' || item?.symbol === 'MSX')
                }
                setOrderCount(list.length)
            }
        } catch (_) {
            setOrderCount(0)
        }
    }, [isLoggedIn, source])

    useEffect(() => {
        if (marketType !== MARKET_TYPE.SPOT) return
        fetchOrderCount()
        emitter.on('DEALS_DONE', fetchOrderCount)
        return () => emitter.off('DEALS_DONE', fetchOrderCount)
    }, [fetchOrderCount, i18n.language, marketType])

    const spotTabMap = useMemo(() => buildSpotTabMap(source), [source])

    const contractTabMap = useMemo(
        () => ({
            [CONTRACT_TABS.CURRENT_ORDERS]: (
                <ContractCurrentOrdersTab onCountChange={setContractOrderCount} />
            ),
            [CONTRACT_TABS.HISTORY_ORDERS]: <ContractHistoryOrdersTab />,
            [CONTRACT_TABS.HISTORY_POSITIONS]: <ContractPositionHistoryTab />,
            [CONTRACT_TABS.TRADE_HISTORY]: <ContractTradeHistoryTab />,
            [CONTRACT_TABS.FUNDING_RATE]: <ContractFundingRateTab />,
        }),
        [setContractOrderCount],
    )

    const isSpot = marketType === MARKET_TYPE.SPOT
    const isContract = marketType === MARKET_TYPE.CONTRACT
    const isAssetBill = marketType === MARKET_TYPE.ASSET_BILL
    const activeLang = isSpot ? downloadLang : contractDownloadLang
    const setActiveLang = isSpot ? setDownloadLang : setContractDownloadLang
    const isDownloading = isSpot ? downloading : contractDownloading
    const onDownload = isSpot ? handleDownload : handleContractDownload
    const titleLabel = isSpot
        ? `${t('dela_spot')}${t('account_asset_records')}`
        : isContract
          ? `${t('tab_bar_text_contract')}${t('account_asset_records')}`
          : t('account_asset_bill')

    const tabs = isSpot
        ? [
              {
                  key: SPOT_TABS.CURRENT,
                  label: `${t('ok_component_okline_trade_settings_show_order_line')} (${orderCount})`,
              },
              { key: SPOT_TABS.HISTORY_ORDER, label: t('stonks_new_trade_history_orders') },
              { key: SPOT_TABS.TRADE_HISTORY, label: t('stonks_new_trade_history') },
          ]
        : isContract
          ? [
                {
                    key: CONTRACT_TABS.CURRENT_ORDERS,
                    label: `${t('ok_component_okline_trade_settings_show_order_line')} (${contractOrderCount})`,
                },
                { key: CONTRACT_TABS.HISTORY_ORDERS, label: t('stonks_new_trade_history_orders') },
                { key: CONTRACT_TABS.HISTORY_POSITIONS, label: t('stonks_position_history') },
                { key: CONTRACT_TABS.TRADE_HISTORY, label: t('stonks_trade_history') },
                { key: CONTRACT_TABS.FUNDING_RATE, label: t('stonks_funding_rate') },
            ]
          : [
                { key: ASSET_BILL_TABS.DEPOSIT, label: t('ipo_subscribe_deposit') },
                { key: ASSET_BILL_TABS.WITHDRAW, label: t('account_asset_withdraw') },
                { key: ASSET_BILL_TABS.INTERNAL_TRANSFER, label: t('account_asset_internal_transfer') },
                { key: ASSET_BILL_TABS.TRANSFER, label: t('account_asset_transfer') },
            ]

    const showDownloadBtn =
        (isSpot && activeTab === SPOT_TABS.TRADE_HISTORY) ||
        (isContract && activeTab === CONTRACT_TABS.TRADE_HISTORY)

    useEffect(() => {
        const frameId = requestAnimationFrame(() => {
            tabScrollRef.current?.scrollTo?.({ x: 0, animated: false })
        })

        return () => cancelAnimationFrame(frameId)
    }, [marketType, tabs.length])

    return (
        <SafeAreaView
            edges={['top', 'bottom']}
            className="flex-1 bg-[--bg-color]"
            style={styles.safeArea}
        >
            <View style={styles.topBar}>
                <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
                    <Icon size={20} className="text-[--color-text]" icon="&#xe6e1;" />
                </Pressable>
                <Pressable style={styles.topTitleWrap} onPress={openMarketTypeSheet}>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.topTitle}
                        fontFamily="medium"
                    >
                        {titleLabel}
                    </AppText>
                    <Animated.View style={marketTypeArrowAnimatedStyle}>
                        <Icon size={scaleUp(18)} className="text-[--color-text]" icon="&#xe62a;" />
                    </Animated.View>
                </Pressable>
                {showDownloadBtn && (
                    <Pressable
                        style={styles.downloadBtn}
                        onPress={() => requireLogin(() => downloadSheetRef.current?.open())}
                    >
                        <HistoryDownload size={22} />
                    </Pressable>
                )}
            </View>

            <ScrollView
                ref={tabScrollRef}
                key={marketType}
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.tabScroll}
                contentContainerStyle={styles.tabRow}
                className="border-b border-[--color-border-line]"
            >
                {tabs.map((tab) => (
                    <Pressable
                        key={tab.key}
                        onPress={() => setActiveTab(tab.key)}
                        style={styles.tabItem}
                    >
                        <AppText
                            className={
                                activeTab === tab.key
                                    ? 'text-[--color-text]'
                                    : 'text-[--color-text-subtle]'
                            }
                            style={styles.tabText}
                            fontFamily="medium"
                            useFontForAllLanguages
                        >
                            {tab.label}
                        </AppText>
                        {activeTab === tab.key && (
                            <View style={styles.tabActiveDash} className="bg-[--color-text]" />
                        )}
                    </Pressable>
                ))}
            </ScrollView>

            <View style={styles.listContainer}>
                {isSpot
                    ? spotTabMap[activeTab]
                    : isAssetBill
                      ? ASSET_BILL_TAB_MAP[activeTab]
                      : contractTabMap[activeTab]}
            </View>

            {/* 市场类型切换 */}
            <BottomCard ref={marketTypeSheetRef} handleChanges={handleMarketTypeSheetChanges}>
                <AppText
                    className="text-[--color-text]"
                    style={styles.sheetTitle}
                    fontFamily="medium"
                >
                    {t('commonall_filter_title_history')}
                </AppText>
                <Pressable
                    style={[styles.sheetOptionRow, styles.sheetOptionRowNoBorder]}
                    onPress={() => handleSelectMarketType(MARKET_TYPE.ASSET_BILL)}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetOptionText}
                        fontFamily="medium"
                    >
                        {t('account_asset_bill')}
                    </AppText>
                    {marketType === MARKET_TYPE.ASSET_BILL && (
                        <ChooseIcon size={proportionalScale(16)} />
                    )}
                </Pressable>
                <Pressable
                    style={[styles.sheetOptionRow, styles.sheetOptionRowNoBorder]}
                    onPress={() => handleSelectMarketType(MARKET_TYPE.SPOT)}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetOptionText}
                        fontFamily="medium"
                    >
                        {`${t('dela_spot')}${t('account_asset_records')}`}
                    </AppText>
                    {marketType === MARKET_TYPE.SPOT && <ChooseIcon size={proportionalScale(16)} />}
                </Pressable>
                <Pressable
                    style={[styles.sheetOptionRow, styles.sheetOptionRowNoBorder]}
                    onPress={() => handleSelectMarketType(MARKET_TYPE.CONTRACT)}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetOptionText}
                        fontFamily="medium"
                    >
                        {`${t('tab_bar_text_contract')}${t('account_asset_records')}`}
                    </AppText>
                    {marketType === MARKET_TYPE.CONTRACT && (
                        <ChooseIcon size={proportionalScale(16)} />
                    )}
                </Pressable>
                <Pressable
                    style={[styles.sheetOptionRow, styles.sheetOptionRowNoBorder]}
                    onPress={() => handleSelectMarketType('ipo')}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetOptionText}
                        fontFamily="medium"
                    >
                        {t('ipo_record_title')}
                    </AppText>
                </Pressable>
            </BottomCard>

            {/* 导出 */}
            <BottomCard ref={downloadSheetRef}>
                <AppText
                    className="text-[--color-text]"
                    style={styles.sheetTitle}
                    fontFamily="medium"
                >
                    {t('stonks_history_download_title')}
                </AppText>
                <Pressable style={styles.sheetOptionRow} onPress={() => setActiveLang('zh')}>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetOptionText}
                        fontFamily="medium"
                    >
                        {t('stonks_history_download_lang_zh')}
                    </AppText>
                    {activeLang === 'zh' && <ChooseIcon size={proportionalScale(16)} />}
                </Pressable>
                <Pressable style={styles.sheetOptionRow} onPress={() => setActiveLang('en')}>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetOptionText}
                        fontFamily="medium"
                    >
                        {t('stonks_history_download_lang_en')}
                    </AppText>
                    {activeLang === 'en' && <ChooseIcon size={proportionalScale(16)} />}
                </Pressable>
                <Pressable
                    disabled={isDownloading}
                    onPress={() => onDownload(() => downloadSheetRef.current?.close())}
                    className={
                        isDownloading ? 'bg-[--color-text-subtle-weak]' : 'bg-[--color-text]'
                    }
                    style={styles.sheetDownloadBtn}
                >
                    <AppText
                        className={
                            isDownloading ? 'text-[--color-text-subtle]' : 'text-[--bg-color]'
                        }
                        style={styles.sheetDownloadBtnText}
                        fontFamily="semibold"
                    >
                        {isDownloading
                            ? t('stonks_history_downloading')
                            : t('stonks_history_download_btn')}
                    </AppText>
                </Pressable>
            </BottomCard>
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
    },
    topBar: {
        height: proportionalVerticalScale(40),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: proportionalScale(12),
    },
    backBtn: {
        position: 'absolute',
        left: proportionalScale(12),
        width: proportionalScale(30),
        height: proportionalScale(30),
        justifyContent: 'center',
        alignItems: 'center',
    },
    downloadBtn: {
        position: 'absolute',
        right: proportionalScale(12),
        width: proportionalScale(30),
        height: proportionalScale(30),
        justifyContent: 'center',
        alignItems: 'center',
    },
    topTitleWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(4),
    },
    topTitle: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalFontScale(24),
        fontWeight: '500',
        includeFontPadding: false,
    },
    topTitleArrow: {
        fontSize: proportionalFontScale(12),
        marginTop: proportionalVerticalScale(2),
    },
    tabRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(24),
        paddingHorizontal: proportionalScale(16),
    },
    tabScroll: {
        flexGrow: 0,
    },
    tabItem: {
        position: 'relative',
        paddingVertical: proportionalVerticalScale(12),
        alignItems: 'center',
    },
    tabText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        fontWeight: '500',
    },
    tabActiveDash: {
        position: 'absolute',
        bottom: -StyleSheet.hairlineWidth,
        width: proportionalScale(16),
        height: proportionalVerticalScale(2),
        // borderRadius: proportionalScale(2),
    },
    listContainer: {
        flex: 1,
    },
    sheetTitle: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        fontWeight: '500',
        textAlign: 'center',
        marginBottom: proportionalVerticalScale(18),
    },
    sheetOptionRow: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        // paddingHorizontal: proportionalScale(16),
        paddingVertical: proportionalVerticalScale(14),
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.06)',
    },
    sheetOptionText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        fontWeight: '500',
    },
    sheetOptionRowNoBorder: {
        borderBottomColor: 'transparent',
    },
    sheetDownloadBtn: {
        marginTop: proportionalVerticalScale(22),
        marginBottom: proportionalVerticalScale(16),
        width: '100%',
        borderRadius: proportionalScale(999),
        minHeight: proportionalVerticalScale(48),
        justifyContent: 'center',
        alignItems: 'center',
    },
    sheetDownloadBtnText: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalFontScale(24),
        fontWeight: '600',
    },
})
