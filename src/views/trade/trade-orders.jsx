import { View, StyleSheet, Pressable, ScrollView } from 'react-native'
import { useState, useEffect, useCallback } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useNavigation, useRoute } from '@react-navigation/native'
import { Buffer } from 'buffer'
import * as FileSystem from 'expo-file-system/legacy'
import * as Sharing from 'expo-sharing'
import { stockLimitOrders, stockOrderRecordExport } from '@/api/us-trade.js'
import { useSelector } from 'react-redux'
import Icon from '@/components/Icon'
import CurrentEntrustment from '@/views/stonks100-details-v2/components/CurrentEntrustment'
import OrderHistory from '@/views/stonks100-details-v2/components/OrderHistory'
import { emitter } from '@/utils/bus'
import { useToast } from '@/hooks/useToast.jsx'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'

import {
    Actionsheet,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
    ActionsheetBackdrop,
} from '@/components/ui/actionsheet'
import {
    proportionalVerticalScale,
    proportionalFontScale,
    proportionalScale,
} from '@/utils/size-matters'
import HistoryDownload from '@/assets/icon/trade/HistoryDownload'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import AppText from '@/components/AppText'
import ContractCurrentOrdersTab from '@/views/trade/components/contract-history/ContractCurrentOrdersTab'
import ContractHistoryOrdersTab from '@/views/trade/components/contract-history/ContractHistoryOrdersTab'
import ContractPositionHistoryTab from '@/views/trade/components/contract-history/ContractPositionHistoryTab'
import ContractTradeHistoryTab from '@/views/trade/components/contract-history/ContractTradeHistoryTab'
import ContractFundingRateTab from '@/views/trade/components/contract-history/ContractFundingRateTab'

const scaleUp = (size) => proportionalScale(size)
const MARKET_TYPE = { SPOT: 'spot', CONTRACT: 'contract' }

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

const DEFAULT_DOWNLOAD_LANG = 'zh'
const normalizeExportLang = (lang) => (lang === 'en' ? 'en' : 'zh')

const toBase64 = async (value) => {
    if (!value) return ''
    if (typeof value === 'string') return value
    if (value instanceof ArrayBuffer) {
        return Buffer.from(value).toString('base64')
    }
    if (ArrayBuffer.isView(value)) {
        return Buffer.from(value.buffer, value.byteOffset, value.byteLength).toString('base64')
    }
    if (typeof value?.arrayBuffer === 'function') {
        const arrayBuffer = await value.arrayBuffer()
        return Buffer.from(arrayBuffer).toString('base64')
    }
    throw new Error('invalid-export-data')
}

const getExportFileName = (lang) => `${lang === 'zh' ? '现货历史记录' : 'SpotHistoryRecord'}.xlsx`

export default function TradeOrdersPage() {
    const { isLoggedIn } = useSelector((state) => state.user)
    const route = useRoute()
    const initialMarketType = route.params?.marketType ?? MARKET_TYPE.SPOT
    const [marketType, setMarketType] = useState(initialMarketType)
    const [activeTab, setActiveTab] = useState(
        initialMarketType === MARKET_TYPE.CONTRACT
            ? CONTRACT_TABS.CURRENT_ORDERS
            : SPOT_TABS.CURRENT,
    )
    const [orderCount, setOrderCount] = useState(0)
    const { i18n, t } = useTranslation()
    const navigation = useNavigation()
    const toast = useToast()
    const { requireLogin } = useRequireLogin()
    const [showMarketTypeSheet, setShowMarketTypeSheet] = useState(false)
    const [showDownloadSheet, setShowDownloadSheet] = useState(false)
    const [downloadLang, setDownloadLang] = useState(DEFAULT_DOWNLOAD_LANG)
    const [downloading, setDownloading] = useState(false)

    const handleSelectMarketType = useCallback((type) => {
        setMarketType(type)
        setActiveTab(
            type === MARKET_TYPE.CONTRACT ? CONTRACT_TABS.CURRENT_ORDERS : SPOT_TABS.CURRENT,
        )
        setShowMarketTypeSheet(false)
    }, [])

    const fetchOrderCount = useCallback(async () => {
        if (!isLoggedIn) {
            setOrderCount(0)
            return
        }
        try {
            const res = await stockLimitOrders({ symbol: '', userId: 1 })
            if (res?.extra?.code === 0) {
                setOrderCount(Array.isArray(res.data) ? res.data.length : 0)
            }
        } catch (_) {
            setOrderCount(0)
        }
    }, [isLoggedIn])

    useEffect(() => {
        if (marketType !== MARKET_TYPE.SPOT) return
        fetchOrderCount()
        emitter.on('DEALS_DONE', fetchOrderCount)
        return () => emitter.off('DEALS_DONE', fetchOrderCount)
    }, [fetchOrderCount, i18n.language, marketType])

    const handleDownloadRecord = useCallback(async () => {
        if (downloading) return
        setDownloading(true)
        try {
            const lang = normalizeExportLang(downloadLang)
            const res = await stockOrderRecordExport({ lang })

            if (res?.extra?.code && res.extra.code !== 0) {
                throw new Error(res.extra.msg || t('stonks_history_download_failed'))
            }

            const rawData = res?.data ?? res

            if (rawData && (rawData instanceof ArrayBuffer || rawData.byteLength !== undefined)) {
                try {
                    const text = new TextDecoder().decode(new Uint8Array(rawData))
                    const json = JSON.parse(text)
                    if (json.code && json.code !== 0) {
                        throw new Error(json.msg || t('stonks_history_download_failed'))
                    }
                } catch (e) {
                    if (e instanceof SyntaxError) {
                        /* not JSON, is valid file data */
                    } else throw e
                }
            }

            if (!rawData) throw new Error(t('stonks_history_download_failed'))
            const base64 = await toBase64(rawData)
            if (!base64) throw new Error('empty-file')

            const fileName = getExportFileName(lang)
            const dir = FileSystem.cacheDirectory || FileSystem.documentDirectory
            const fileUri = `${dir}${fileName}`
            await FileSystem.writeAsStringAsync(fileUri, base64, {
                encoding: FileSystem.EncodingType.Base64,
            })
            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(fileUri, {
                    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    UTI: 'org.openxmlformats.spreadsheetml.sheet',
                    dialogTitle: t('stonks_history_download_btn'),
                })
            }
            setShowDownloadSheet(false)
            toast.show({ message: t('stonks_history_download_success'), type: 'success' })
        } catch (error) {
            console.error('[ 历史下载错误 ] >', error)
            toast.show({
                message: error?.message || t('stonks_history_download_failed'),
                type: 'error',
            })
        } finally {
            setDownloading(false)
        }
    }, [downloadLang, downloading, t, toast])

    const isSpot = marketType === MARKET_TYPE.SPOT
    const titleLabel = isSpot
        ? `${t('commonall_enterfield_btn_trade')}(${t('dela_spot')})`
        : `${t('commonall_enterfield_btn_trade')}(${t('tab_bar_text_contract')})`

    const tabs = isSpot
        ? [
              {
                  key: SPOT_TABS.CURRENT,
                  label: `${t('ok_component_okline_trade_settings_show_order_line')} (${orderCount})`,
              },
              { key: SPOT_TABS.HISTORY_ORDER, label: t('stonks_new_trade_history_orders') },
              { key: SPOT_TABS.TRADE_HISTORY, label: t('stonks_new_trade_history') },
          ]
        : [
              {
                  key: CONTRACT_TABS.CURRENT_ORDERS,
                  label: t('ok_component_okline_trade_settings_show_order_line'),
              },
              { key: CONTRACT_TABS.HISTORY_ORDERS, label: t('stonks_new_trade_history_orders') },
              { key: CONTRACT_TABS.HISTORY_POSITIONS, label: t('stonks_position_history') },
              { key: CONTRACT_TABS.TRADE_HISTORY, label: t('stonks_trade_history') },
              { key: CONTRACT_TABS.FUNDING_RATE, label: t('stonks_funding_rate') },
          ]

    const showDownloadBtn = isSpot && activeTab === SPOT_TABS.TRADE_HISTORY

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
                <Pressable style={styles.topTitleWrap} onPress={() => setShowMarketTypeSheet(true)}>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.topTitle}
                        fontFamily="medium"
                    >
                        {titleLabel}
                    </AppText>
                    <Icon size={scaleUp(18)} className="text-[--color-text]" icon="&#xe62a;" />
                </Pressable>
                {showDownloadBtn && (
                    <Pressable
                        style={styles.downloadBtn}
                        onPress={() => requireLogin(() => setShowDownloadSheet(true))}
                    >
                        <HistoryDownload size={22} />
                    </Pressable>
                )}
            </View>

            <ScrollView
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
                {isSpot ? (
                    activeTab === SPOT_TABS.CURRENT ? (
                        <CurrentEntrustment
                            fillContainer
                            nestedInScrollView={false}
                            removeBottomPadding
                        />
                    ) : activeTab === SPOT_TABS.HISTORY_ORDER ? (
                        <OrderHistory fillContainer removeTopPadding />
                    ) : (
                        <OrderHistory statusFilter={2} fillContainer removeTopPadding />
                    )
                ) : activeTab === CONTRACT_TABS.CURRENT_ORDERS ? (
                    <ContractCurrentOrdersTab />
                ) : activeTab === CONTRACT_TABS.HISTORY_ORDERS ? (
                    <ContractHistoryOrdersTab />
                ) : activeTab === CONTRACT_TABS.HISTORY_POSITIONS ? (
                    <ContractPositionHistoryTab />
                ) : activeTab === CONTRACT_TABS.TRADE_HISTORY ? (
                    <ContractTradeHistoryTab />
                ) : (
                    <ContractFundingRateTab />
                )}
            </View>

            {/* 市场类型切换 */}
            <Actionsheet
                isOpen={showMarketTypeSheet}
                snapPoints={[28]}
                onClose={() => setShowMarketTypeSheet(false)}
            >
                <ActionsheetBackdrop className="bg-[#000000]" />
                <ActionsheetContent className="bg-[--color-background-window] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator
                            className="bg-[--color-text]"
                            style={styles.dragIndicator}
                        />
                    </ActionsheetDragIndicatorWrapper>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetTitle}
                        fontFamily="medium"
                    >
                        {t('stonks_asset_account')}
                    </AppText>
                    <Pressable
                        style={styles.sheetOptionRow}
                        onPress={() => handleSelectMarketType(MARKET_TYPE.SPOT)}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.sheetOptionText}
                            fontFamily="medium"
                        >
                            {`${t('commonall_enterfield_btn_trade')}(${t('dela_spot')})`}
                        </AppText>
                        {marketType === MARKET_TYPE.SPOT && (
                            <ChooseIcon size={proportionalScale(16)} />
                        )}
                    </Pressable>
                    <Pressable
                        style={styles.sheetOptionRow}
                        onPress={() => handleSelectMarketType(MARKET_TYPE.CONTRACT)}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.sheetOptionText}
                            fontFamily="medium"
                        >
                            {`${t('commonall_enterfield_btn_trade')}(${t('dela_contract')})`}
                        </AppText>
                        {marketType === MARKET_TYPE.CONTRACT && (
                            <ChooseIcon size={proportionalScale(16)} />
                        )}
                    </Pressable>
                </ActionsheetContent>
            </Actionsheet>

            {/* 现货导出 */}
            <Actionsheet
                isOpen={showDownloadSheet}
                snapPoints={[36]}
                onClose={() => setShowDownloadSheet(false)}
            >
                <ActionsheetBackdrop className="bg-[#000000]" />
                <ActionsheetContent className="bg-[--color-background-window] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator
                            className="bg-[--color-text]"
                            style={styles.dragIndicator}
                        />
                    </ActionsheetDragIndicatorWrapper>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetTitle}
                        fontFamily="medium"
                    >
                        {t('stonks_history_download_title')}
                    </AppText>
                    <Pressable style={styles.sheetOptionRow} onPress={() => setDownloadLang('zh')}>
                        <AppText
                            className="text-[--color-text]"
                            style={styles.sheetOptionText}
                            fontFamily="medium"
                        >
                            {t('stonks_history_download_lang_zh')}
                        </AppText>
                        {downloadLang === 'zh' && <ChooseIcon size={proportionalScale(16)} />}
                    </Pressable>
                    <Pressable style={styles.sheetOptionRow} onPress={() => setDownloadLang('en')}>
                        <AppText
                            className="text-[--color-text]"
                            style={styles.sheetOptionText}
                            fontFamily="medium"
                        >
                            {t('stonks_history_download_lang_en')}
                        </AppText>
                        {downloadLang === 'en' && <ChooseIcon size={proportionalScale(16)} />}
                    </Pressable>
                    <Pressable
                        disabled={downloading}
                        onPress={handleDownloadRecord}
                        className={
                            downloading ? 'bg-[--color-text-subtle-weak]' : 'bg-[--color-text-up]'
                        }
                        style={styles.sheetDownloadBtn}
                    >
                        <AppText
                            className={
                                downloading
                                    ? 'text-[--color-text-subtle]'
                                    : 'text-[--color-text-dark]'
                            }
                            style={styles.sheetDownloadBtnText}
                            fontFamily="semibold"
                        >
                            {downloading
                                ? t('stonks_history_downloading')
                                : t('stonks_history_download_btn')}
                        </AppText>
                    </Pressable>
                </ActionsheetContent>
            </Actionsheet>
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
        width: proportionalScale(28),
        height: proportionalVerticalScale(3),
        borderRadius: proportionalScale(2),
    },
    listContainer: {
        flex: 1,
    },
    dragIndicator: {
        width: proportionalScale(40),
        marginBottom: proportionalVerticalScale(12),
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
        paddingHorizontal: proportionalScale(16),
        paddingVertical: proportionalVerticalScale(14),
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.06)',
    },
    sheetOptionText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        fontWeight: '500',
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
