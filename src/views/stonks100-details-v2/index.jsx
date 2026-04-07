import { View, ScrollView, StyleSheet, Text, Pressable } from 'react-native'
import { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsFocused, useNavigation } from '@react-navigation/native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { useDispatch, useSelector } from 'react-redux'

import { queryUsStocksDetail, queryUsStocksList, stockLimitOrders } from '@/api/us-trade.js'
import Transaction from './components/Transaction'
import CurrentEntrustment from './components/CurrentEntrustment'
import CurrentHoldings from './components/CurrentHoldings'
import DetailHeader from './components/DetailHeader'
import { setStonk100ListStore } from '@/store/slices/dealslices'
import Icon from '@/components/Icon'
import { emitter } from '@/utils/bus.js'
import { TAB_BAR_PROTRUSION_HEIGHT } from '@/navigation/tab-bar-constants'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const scaleUpFont = (n) => proportionalFontScale(n)
const scaleUp = (n) => proportionalScale(n)
const scaleUpVertical = (n) => proportionalVerticalScale(n)

const Stonks100Details = ({ route }) => {
    const detailInfo = route?.params?.params || route?.params || {}
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    const isFocused = useIsFocused()
    const dispatch = useDispatch()
    const insets = useSafeAreaInsets()
    const [currentUS, setCurrentUS] = useState({})
    const [bottomTab, setBottomTab] = useState(0)
    const [orderCount, setOrderCount] = useState(0)
    const { myAcctPosList } = useSelector((state) => state.deal)
    const { isLoggedIn } = useSelector((state) => state.user)

    const warmStonksListCache = useCallback(async () => {
        try {
            const res = await queryUsStocksList({ page: 1, pageSize: 260 })
            dispatch(setStonk100ListStore(res?.data?.data ?? []))
        } catch (error) {
            console.error('Error warming stonks list cache:', error)
        }
    }, [dispatch])

    const fetchOrderCount = useCallback(async () => {
        if (!isLoggedIn) { setOrderCount(0); return }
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
            if (res.extra.code == 0) { setCurrentUS(res.data); return true }
            return false
        } catch (error) {
            console.error('Error fetching stock details:', error)
            return false
        }
    }

    const getStock = async () => {
        queryUsStocksList({ page: 1, pageSize: 2 }).then((res) => {
            if (res.data.data) { setCurrentUS(res.data.data[0]) }
            else { setCurrentUS({ symbol: 'AAPL' }) }
        })
    }

    const fetchData = async () => {
        if (detailInfo && typeof detailInfo === 'object') {
            if (Object.keys(detailInfo)?.length > 1) { setCurrentUS(detailInfo); return }
            else if (Object.keys(detailInfo)?.length == 1 && detailInfo.symbol) {
                const res = await getStockDetail()
                if (res) return
            }
        }
        await getStock()
    }

    useEffect(() => { fetchData() }, [detailInfo?.symbol])
    useEffect(() => { if (!isFocused) return; warmStonksListCache() }, [isFocused, warmStonksListCache])

    useEffect(() => {
        fetchOrderCount()
        emitter.on('DEALS_DONE', fetchOrderCount)
        return () => emitter.off('DEALS_DONE', fetchOrderCount)
    }, [fetchOrderCount])

    const goRwaContract = useCallback(() => {
        navigation.navigate('BottomTabs', {
            screen: 'ContractPage',
            params: { symbol: currentUS?.symbol || 'TSLA' },
        })
    }, [navigation, currentUS?.symbol])

    const goCryptoContract = useCallback(() => {
        navigation.navigate('BottomTabs', {
            screen: 'ContractPage',
            params: { symbol: 'BTCUSDT' },
        })
    }, [navigation])

    const goOrderHistory = useCallback(() => {
        navigation.navigate('Stonks100ChartDetailsV2', currentUS)
    }, [navigation, currentUS])

    const assetCount = myAcctPosList?.length ?? 0

    return (
        <SafeAreaView
            edges={['top']}
            className="flex-1 bg-[--bg-color]"
        >
            {/* 顶部三 tab */}
            <View style={styles.topRow}>
                <Text className="text-[--color-text] font-bold" style={styles.topTabTextActive}>
                    RWA
                </Text>
                <Pressable onPress={goRwaContract}>
                    <Text className="text-[--color-text-subtle]" style={styles.topTabText}>
                        {t('personal_center_rwa_contract')}
                    </Text>
                </Pressable>
                <Pressable onPress={goCryptoContract}>
                    <Text className="text-[--color-text-subtle]" style={styles.topTabText}>
                        {t('personal_center_spot_contract')}
                    </Text>
                </Pressable>
            </View>

            <DetailHeader currentUS={currentUS} />

            {isFocused ? (
                <ScrollView
                    style={styles.scrollContent}
                    contentContainerStyle={{ paddingBottom: proportionalVerticalScale(TAB_BAR_PROTRUSION_HEIGHT) }}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    <Transaction currentUS={currentUS} />

                    {/* 底部：当前委托 / 资产 */}
                    <View style={styles.bottomSection}>
                        <View style={styles.bottomTabRow}>
                            <View style={styles.bottomTabLeft}>
                                <Pressable
                                    onPress={() => setBottomTab(0)}
                                    style={[
                                        styles.bottomTabItem,
                                        bottomTab === 0 && styles.bottomTabItemActive,
                                    ]}
                                >
                                    <Text
                                        className={
                                            bottomTab === 0
                                                ? 'text-[--color-text] font-semibold'
                                                : 'text-[--color-text-subtle]'
                                        }
                                        style={styles.bottomTabText}
                                    >
                                        {t('ok_component_okline_trade_settings_show_order_line')} ({orderCount})
                                    </Text>
                                </Pressable>
                                <Pressable
                                    onPress={() => setBottomTab(1)}
                                    style={[
                                        styles.bottomTabItem,
                                        bottomTab === 1 && styles.bottomTabItemActive,
                                    ]}
                                >
                                    <Text
                                        className={
                                            bottomTab === 1
                                                ? 'text-[--color-text] font-semibold'
                                                : 'text-[--color-text-subtle]'
                                        }
                                        style={styles.bottomTabText}
                                    >
                                        {t('stonks_my_token')} ({assetCount})
                                    </Text>
                                </Pressable>
                            </View>
                            <Pressable onPress={goOrderHistory} hitSlop={8}>
                                <Icon
                                    size={scaleUp(20)}
                                    className="text-[--color-text]"
                                    icon="&#xe671;"
                                />
                            </Pressable>
                        </View>
                        {bottomTab === 0 ? (
                            <CurrentEntrustment />
                        ) : (
                            <CurrentHoldings />
                        )}
                    </View>
                </ScrollView>
            ) : null}
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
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
    bottomSection: {},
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
})

export default Stonks100Details
