import { View, StyleSheet, Pressable } from 'react-native'
import { useState, useEffect, useCallback } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/native'
import { Buffer } from 'buffer'
import * as FileSystem from 'expo-file-system/legacy'
import * as Sharing from 'expo-sharing'
import { stockLimitOrders, stockOrderRecordExport } from '@/api/us-trade.js'
import { RWA_SPOT_STOCK_TYPE } from '@/features/trade/shared/constants/tradeModes'
import { useSelector } from 'react-redux'
import Icon from '@/components/Icon'
import CurrentEntrustment from './components/CurrentEntrustment'
import OrderHistory from './components/OrderHistory'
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

const TABS = {
    CURRENT: 'current',
    HISTORY_ORDER: 'history_order',
    TRADE_HISTORY: 'trade_history',
}
const CURRENT_MARKET_TYPE_KEY = 'dela_spot'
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

const Stonks100HistoryOrdersV2 = () => {
    const { isLoggedIn } = useSelector((state) => state.user)
    const [activeTab, setActiveTab] = useState(TABS.CURRENT)
    const [orderCount, setOrderCount] = useState(0)
    const { i18n, t } = useTranslation()
    const navigation = useNavigation()
    const toast = useToast()
    const { requireLogin } = useRequireLogin()
    const [showDownloadSheet, setShowDownloadSheet] = useState(false)
    const [downloadLang, setDownloadLang] = useState(DEFAULT_DOWNLOAD_LANG)
    const [downloading, setDownloading] = useState(false)

    const fetchOrderCount = useCallback(async () => {
        if (!isLoggedIn) {
            setOrderCount(0)
            return
        }
        try {
            const res = await stockLimitOrders({
                symbol: '',
                userId: 1,
                stockType: RWA_SPOT_STOCK_TYPE,
            })
            if (res?.extra?.code === 0) {
                setOrderCount(Array.isArray(res.data) ? res.data.length : 0)
            }
        } catch (_) {
            setOrderCount(0)
        }
    }, [isLoggedIn])

    useEffect(() => {
        fetchOrderCount()
        emitter.on('DEALS_DONE', fetchOrderCount)
        return () => emitter.off('DEALS_DONE', fetchOrderCount)
    }, [fetchOrderCount, i18n.language])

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
                <View style={styles.topTitleWrap}>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.topTitle}
                        fontFamily="medium"
                    >
                        {`${t('commonall_enterfield_btn_trade')}(${t(CURRENT_MARKET_TYPE_KEY)})`}
                    </AppText>
                    {/* <AppText className="text-[--color-text-subtle]" style={styles.topTitleArrow} fontFamily="regular">
                        ▼
                    </AppText> */}
                </View>
                {activeTab === TABS.TRADE_HISTORY && (
                    <Pressable
                        style={styles.downloadBtn}
                        onPress={() => requireLogin(() => setShowDownloadSheet(true))}
                    >
                        <HistoryDownload size={22} />
                    </Pressable>
                )}
            </View>

            <View style={styles.tabRow} className="border-b border-[--color-border-line]">
                <Pressable onPress={() => setActiveTab(TABS.CURRENT)} style={styles.tabItem}>
                    <AppText
                        className={
                            activeTab === TABS.CURRENT
                                ? 'text-[--color-text]'
                                : 'text-[--color-text-subtle]'
                        }
                        style={styles.tabText}
                        fontFamily="medium"
                        useFontForAllLanguages
                    >
                        {t('ok_component_okline_trade_settings_show_order_line')} ({orderCount})
                    </AppText>
                    {activeTab === TABS.CURRENT && (
                        <View style={styles.tabActiveDash} className="bg-[--color-text]" />
                    )}
                </Pressable>
                <Pressable onPress={() => setActiveTab(TABS.HISTORY_ORDER)} style={styles.tabItem}>
                    <AppText
                        className={
                            activeTab === TABS.HISTORY_ORDER
                                ? 'text-[--color-text]'
                                : 'text-[--color-text-subtle]'
                        }
                        style={styles.tabText}
                        fontFamily="medium"
                        useFontForAllLanguages
                    >
                        {t('stonks_new_trade_history_orders')}
                    </AppText>
                    {activeTab === TABS.HISTORY_ORDER && (
                        <View style={styles.tabActiveDash} className="bg-[--color-text]" />
                    )}
                </Pressable>
                <Pressable onPress={() => setActiveTab(TABS.TRADE_HISTORY)} style={styles.tabItem}>
                    <AppText
                        className={
                            activeTab === TABS.TRADE_HISTORY
                                ? 'text-[--color-text]'
                                : 'text-[--color-text-subtle]'
                        }
                        style={styles.tabText}
                        fontFamily="medium"
                        useFontForAllLanguages
                    >
                        {t('stonks_new_trade_history')}
                    </AppText>
                    {activeTab === TABS.TRADE_HISTORY && (
                        <View style={styles.tabActiveDash} className="bg-[--color-text]" />
                    )}
                </Pressable>
            </View>

            <View style={styles.listContainer}>
                {activeTab === TABS.CURRENT ? (
                    <CurrentEntrustment
                        fillContainer
                        nestedInScrollView={false}
                        removeBottomPadding
                        source="spot"
                    />
                ) : activeTab === TABS.HISTORY_ORDER ? (
                    <OrderHistory fillContainer removeTopPadding source="spot" />
                ) : (
                    <OrderHistory statusFilter={2} fillContainer removeTopPadding source="spot" />
                )}
            </View>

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
                            downloading
                                ? 'bg-[--color-text-subtle-weak]'
                                : 'bg-[--color-text-green]'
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

export default Stonks100HistoryOrdersV2
