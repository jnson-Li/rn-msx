import { View, ScrollView, StyleSheet, Pressable } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsFocused, useNavigation } from '@react-navigation/native'
import { useDispatch, useSelector } from 'react-redux'

import { queryUsStocksDetail, queryUsStocksList, stockLimitOrders } from '@/api/us-trade.js'
import Transaction from './components/Transaction'
import CurrentEntrustment from './components/CurrentEntrustment'
import CurrentHoldings from './components/CurrentHoldings'
import DetailHeader from './components/DetailHeader'
import { setStonk100ListStore } from '@/store/slices/dealslices'
import Icon from '@/components/Icon'
import { emitter } from '@/utils/bus.js'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import HistoryIcon from '@/assets/icon/trade/HistoryIcon'
import ShareModal from './components/ShareModal'
import AppText from '@/components/AppText'
import { jsTheme } from '@/theme/jstheme'

const scaleUpFont = (n) => proportionalFontScale(n)
const scaleUp = (n) => proportionalScale(n)
const scaleUpVertical = (n) => proportionalVerticalScale(n)

const Stonks100Details = ({ route }) => {
    const detailInfo = route?.params?.params || route?.params || {}
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    const isFocused = useIsFocused()
    const dispatch = useDispatch()
    const { myAcctPosList, stonkList } = useSelector((state) => state.deal)
    const { isLoggedIn, theme } = useSelector((state) => state.user)

    // 优先级：入口完整对象（含 price 等）→ 列表缓存命中的同 symbol 项 → 仅传入的 detailInfo
    // 在 mount 第一帧就让 DetailHeader 拿到价格/涨跌幅，避免一上来骨架闪一下
    const [currentUS, setCurrentUS] = useState(() => {
        if (detailInfo && typeof detailInfo === 'object') {
            if (Object.keys(detailInfo).length > 1) {
                return detailInfo
            }
            if (detailInfo.symbol && Array.isArray(stonkList)) {
                const cached = stonkList.find((item) => item?.symbol === detailInfo.symbol)
                if (cached) return cached
            }
        }
        return detailInfo || {}
    })
    const [bottomTab, setBottomTab] = useState(0)
    const [orderCount, setOrderCount] = useState(0)
    const shareModalRef = useRef(null)

    const warmStonksListCache = useCallback(async () => {
        try {
            const res = await queryUsStocksList({ page: 1, pageSize: 260 })
            dispatch(setStonk100ListStore(res?.data?.data ?? []))
        } catch (error) {
            console.error('Error warming stonks list cache:', error)
        }
    }, [dispatch])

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
        } catch (_) {}
    }, [isLoggedIn])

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
        queryUsStocksList({ page: 1, pageSize: 2 }).then((res) => {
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
            } else if (Object.keys(detailInfo)?.length == 1 && detailInfo.symbol) {
                // 先吃列表缓存（如果有），价格/涨跌幅立刻可见
                const cached = Array.isArray(stonkList)
                    ? stonkList.find((item) => item?.symbol === detailInfo.symbol)
                    : null
                if (cached) {
                    setCurrentUS(cached)
                }
                const res = await getStockDetail()
                if (res) return
            }
        }
        await getStock()
    }

    useEffect(() => {
        let cancelled = false

        const load = async () => {
            try {
                await fetchData()
            } catch (error) {
                if (!cancelled) {
                    console.error('Error fetching stonks detail page data:', error)
                }
            }
        }

        load()

        return () => {
            cancelled = true
        }
    }, [detailInfo?.symbol])
    useEffect(() => {
        if (!isFocused) return
        warmStonksListCache()
    }, [isFocused, warmStonksListCache])

    useEffect(() => {
        fetchOrderCount()
        emitter.on('DEALS_DONE', fetchOrderCount)
        return () => emitter.off('DEALS_DONE', fetchOrderCount)
    }, [fetchOrderCount])

    const goRwaContract = useCallback(() => {
        navigation.navigate('ContractDetails', { symbol: currentUS?.symbol || 'TSLA' })
    }, [navigation, currentUS?.symbol])

    const goCryptoContract = useCallback(() => {
        navigation.navigate('ContractDetails', { symbol: 'BTCUSDT' })
    }, [navigation])

    const goOrderHistory = useCallback(() => {
        navigation.navigate('Stonks100HistoryOrdersV2', currentUS)
    }, [navigation, currentUS])

    const assetCount = myAcctPosList?.length ?? 0
    const transactionPanel = useMemo(() => <Transaction currentUS={currentUS} />, [currentUS])

    return (
        <SafeAreaView
            edges={['top', 'bottom']}
            className="flex-1 bg-[--bg-color]"
            style={styles.safeArea}
        >
            <StatusBar
                style={theme === 'dark' ? 'light' : 'dark'}
                translucent={true}
                backgroundColor={jsTheme[theme].bgColor}
            />
            {/* 顶部三 tab */}
            {/* <View style={styles.topRow}>
                <AppText
                    className="text-[--color-text] font-bold"
                    style={styles.topTabTextActive}
                    fontFamily="bold"
                >
                    RWA
                </AppText>
                <Pressable onPress={goRwaContract}>
                    <AppText
                        className="text-[--color-text-subtle]"
                        style={styles.topTabText}
                        fontFamily="regular"
                    >
                        {t('personal_center_rwa_contract')}
                    </AppText>
                </Pressable>
                <Pressable onPress={goCryptoContract}>
                    <AppText
                        className="text-[--color-text-subtle]"
                        style={styles.topTabText}
                        fontFamily="regular"
                    >
                        {t('personal_center_spot_contract')}
                    </AppText>
                </Pressable>
            </View> */}

            <DetailHeader currentUS={currentUS} />

            {isFocused ? (
                <ScrollView
                    style={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {transactionPanel}

                    {/* 底部：当前委托 / 资产 */}
                    <View
                        style={styles.bottomSection}
                        className="border-t border-[--color-border-line]"
                    >
                        <View style={styles.bottomTabRow}>
                            <View style={styles.bottomTabLeft}>
                                <Pressable
                                    onPress={() => setBottomTab(0)}
                                    style={[styles.bottomTabItem]}
                                >
                                    <AppText
                                        className={
                                            bottomTab === 0
                                                ? 'text-[--color-text] font-semibold'
                                                : 'text-[--color-text-subtle]'
                                        }
                                        style={styles.bottomTabText}
                                        fontFamily={'medium'}
                                        useFontForAllLanguages
                                    >
                                        {t('ok_component_okline_trade_settings_show_order_line')} (
                                        {orderCount})
                                    </AppText>
                                </Pressable>
                                <Pressable
                                    onPress={() => setBottomTab(1)}
                                    style={[styles.bottomTabItem]}
                                >
                                    <AppText
                                        className={
                                            bottomTab === 1
                                                ? 'text-[--color-text] font-semibold'
                                                : 'text-[--color-text-subtle]'
                                        }
                                        style={styles.bottomTabText}
                                        fontFamily={'medium'}
                                        useFontForAllLanguages
                                    >
                                        {t('stonks_assets_tab_title')} ({assetCount})
                                    </AppText>
                                </Pressable>
                            </View>
                            <Pressable onPress={goOrderHistory} hitSlop={8}>
                                <HistoryIcon size={scaleUp(22)} />
                            </Pressable>
                        </View>
                        <View style={bottomTab !== 0 ? styles.hiddenTab : styles.tabContentWrap}>
                            <CurrentEntrustment fillContainer />
                        </View>
                        <View style={bottomTab !== 1 ? styles.hiddenTab : styles.tabContentWrap}>
                            <CurrentHoldings shareDialogRef={shareModalRef} />
                        </View>
                    </View>
                </ScrollView>
            ) : null}
            <ShareModal ref={shareModalRef} />
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        paddingTop: proportionalVerticalScale(16),
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: scaleUp(16),
        gap: scaleUp(20),
        marginBottom: scaleUpVertical(8),
    },
    topTabTextActive: {
        fontSize: scaleUpFont(18),
        lineHeight: scaleUpFont(24),
    },
    topTabText: {
        fontSize: scaleUpFont(15),
        lineHeight: scaleUpFont(22),
    },
    scrollContent: {
        flex: 1,
    },
    bottomSection: {
        marginTop: scaleUpVertical(15),
        paddingTop: scaleUpVertical(15),
    },
    bottomTabRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: scaleUp(16),
        paddingTop: scaleUpVertical(8),
        paddingBottom: scaleUpVertical(6),
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(255,255,255,0.06)',
    },
    bottomTabLeft: {
        flexDirection: 'row',
        gap: scaleUp(24),
    },
    bottomTabItem: {
        paddingBottom: scaleUpVertical(6),
    },
    bottomTabItemActive: {
        borderBottomWidth: 2,
        borderBottomColor: '#00C805',
    },
    bottomTabText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    tabContentWrap: {
        minHeight: scaleUpVertical(300),
    },
    hiddenTab: {
        display: 'none',
    },
})

export default Stonks100Details
