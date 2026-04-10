import { View, StyleSheet, Text, Pressable } from 'react-native'
import { useState, useEffect, useCallback } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/native'
import { stockLimitOrders } from '@/api/us-trade.js'
import { useSelector } from 'react-redux'
import Icon from '@/components/Icon'
import CurrentEntrustment from './components/CurrentEntrustment'
import OrderHistory from './components/OrderHistory'
import { emitter } from '@/utils/bus'
import {
    proportionalVerticalScale,
    proportionalFontScale,
    proportionalScale,
} from '@/utils/size-matters'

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
        backgroundColor: '#000',
    },
    listContainer: {
        flex: 1,
    },
})

const TABS = {
    CURRENT: 'current',
    HISTORY_ORDER: 'history_order',
    TRADE_HISTORY: 'trade_history',
}
const CURRENT_MARKET_TYPE_KEY = 'dela_spot'

const Stonks100HistoryOrdersV2 = () => {
    const { isLoggedIn } = useSelector((state) => state.user)
    const [activeTab, setActiveTab] = useState(TABS.CURRENT)
    const [orderCount, setOrderCount] = useState(0)
    const { i18n, t } = useTranslation()
    const navigation = useNavigation()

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
        fetchOrderCount()
        emitter.on('DEALS_DONE', fetchOrderCount)
        return () => emitter.off('DEALS_DONE', fetchOrderCount)
    }, [fetchOrderCount, i18n.language])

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
                    <Text className="text-[--color-text]" style={styles.topTitle}>
                        {`${t('commonall_enterfield_btn_trade')}(${t(CURRENT_MARKET_TYPE_KEY)})`}
                    </Text>
                    {/* <Text className="text-[--color-text-subtle]" style={styles.topTitleArrow}>
                        ▼
                    </Text> */}
                </View>
            </View>

            <View style={styles.tabRow} className="border-b border-[--color-border-line]">
                <Pressable
                    onPress={() => setActiveTab(TABS.CURRENT)}
                    style={styles.tabItem}
                >
                    <Text
                        className={activeTab === TABS.CURRENT ? 'text-[--color-text]' : 'text-[--color-text-subtle]'}
                        style={styles.tabText}
                    >
                        {t('ok_component_okline_trade_settings_show_order_line')} ({orderCount})
                    </Text>
                    {activeTab === TABS.CURRENT && <View style={styles.tabActiveDash} />}
                </Pressable>
                <Pressable
                    onPress={() => setActiveTab(TABS.HISTORY_ORDER)}
                    style={styles.tabItem}
                >
                    <Text
                        className={activeTab === TABS.HISTORY_ORDER ? 'text-[--color-text]' : 'text-[--color-text-subtle]'}
                        style={styles.tabText}
                    >
                        {t('stonks_new_trade_history_orders')}
                    </Text>
                    {activeTab === TABS.HISTORY_ORDER && <View style={styles.tabActiveDash} />}
                </Pressable>
                <Pressable
                    onPress={() => setActiveTab(TABS.TRADE_HISTORY)}
                    style={styles.tabItem}
                >
                    <Text
                        className={activeTab === TABS.TRADE_HISTORY ? 'text-[--color-text]' : 'text-[--color-text-subtle]'}
                        style={styles.tabText}
                    >
                        {t('stonks_new_trade_history')}
                    </Text>
                    {activeTab === TABS.TRADE_HISTORY && <View style={styles.tabActiveDash} />}
                </Pressable>
            </View>

            <View style={styles.listContainer}>
                {activeTab === TABS.CURRENT ? (
                    <CurrentEntrustment fillContainer />
                ) : activeTab === TABS.HISTORY_ORDER ? (
                    <OrderHistory removeTopPadding />
                ) : (
                    <OrderHistory statusFilter={2} removeTopPadding />
                )}
            </View>
        </SafeAreaView>
    )
}

export default Stonks100HistoryOrdersV2
