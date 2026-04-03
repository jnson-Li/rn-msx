import { View, StyleSheet, Text, Pressable } from 'react-native'
import { useState, useEffect, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { useIsFocused, useNavigation } from '@react-navigation/native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useDispatch } from 'react-redux'

import MainSwipeTabsTabView from '@/components/market/MainSwipeTabsTabView'
import { queryUsStocksDetail, queryUsStocksList } from '@/api/us-trade.js'
import Transaction from './components/Transaction'
import CurrentEntrustment from '@/views/stonks100-details/components/CurrentEntrustment'
import OrderHistory from '@/views/stonks100-details/components/OrderHistory'
import CurrentHoldings from '@/views/stonks100-details/components/CurrentHoldings'
import DetailHeader from './components/DetailHeader'
import { setStonk100ListStore } from '@/store/slices/dealslices'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const scaleUpFont = (n) => proportionalFontScale(n)

const styles = StyleSheet.create({
    safeArea: {
        paddingTop: proportionalVerticalScale(16),
    },
    mainBody: {
        flex: 1,
        minHeight: 0,
        minWidth: 0,
    },
    marketTypeRow: {
        flexDirection: 'row',
        marginHorizontal: proportionalScale(16),
        marginBottom: proportionalVerticalScale(8),
        padding: proportionalScale(4),
        borderRadius: proportionalScale(8),
    },
    marketTypeTab: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: proportionalVerticalScale(10),
        borderRadius: proportionalScale(8),
    },
    marketTypeTabText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    tradeHistoryRow: {
        flex: 1,
        flexDirection: 'row',
        minHeight: 0,
        minWidth: 0,
        paddingHorizontal: proportionalScale(16),
    },
    tradeCol: {
        flex: 1,
        minWidth: 0,
        minHeight: 0,
    },
    historyCol: {
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        paddingLeft: proportionalScale(8),
    },
    historyTitle: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
        fontWeight: '600',
        marginBottom: proportionalVerticalScale(6),
    },
    historyListWrap: {
        flex: 1,
        minHeight: 0,
    },
    bottomSection: {
        flex: 1,
        minHeight: 0,
        minWidth: 0,
    },
    sceneContainer: {
        height: '100%',
    },
})

const Stonks100Details = ({ route }) => {
    const detailInfo = route?.params?.params || route?.params || {}
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    const isFocused = useIsFocused()
    const dispatch = useDispatch()
    const [currentUS, setCurrentUS] = useState({})
    const [activeTabIndex, setActiveTabIndex] = useState(0)

    const warmStonksListCache = useCallback(async () => {
        try {
            const res = await queryUsStocksList({
                page: 1,
                pageSize: 260,
            })
            dispatch(setStonk100ListStore(res?.data?.data ?? []))
        } catch (error) {
            console.error('Error warming stonks list cache:', error)
        }
    }, [dispatch])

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
            } else if (Object.keys(detailInfo)?.length == 1 && detailInfo.symbol) {
                const res = await getStockDetail()
                if (res) return
            }
        }
        await getStock()
    }

    useEffect(() => {
        fetchData()
    }, [detailInfo?.symbol])

    useEffect(() => {
        if (!isFocused) return
        warmStonksListCache()
    }, [isFocused, warmStonksListCache])

    const goCryptoContract = useCallback(() => {
        navigation.navigate('BottomTabs', {
            screen: 'ContractPage',
            params: { symbol: 'BTCUSDT' },
        })
    }, [navigation])

    const bottomRoutes = useMemo(
        () => [
            {
                key: 'entrustment',
                title: t('ok_component_okline_trade_settings_show_order_line'),
            },
            {
                key: 'holdings',
                title: t('stonks_my_token'),
            },
        ],
        [t, i18n.language],
    )

    useEffect(() => {
        if (activeTabIndex >= bottomRoutes.length) {
            setActiveTabIndex(0)
        }
    }, [activeTabIndex, bottomRoutes.length])

    const renderBottomScene = useCallback(({ route: r }) => {
        switch (r.key) {
            case 'entrustment':
                return (
                    <View style={styles.sceneContainer}>
                        <CurrentEntrustment />
                    </View>
                )
            case 'holdings':
                return (
                    <View style={styles.sceneContainer}>
                        <CurrentHoldings />
                    </View>
                )
            default:
                return null
        }
    }, [])

    return (
        <SafeAreaView
            edges={['top', 'bottom']}
            className="flex-1 bg-[--bg-color]"
            style={styles.safeArea}
        >
            <DetailHeader currentUS={currentUS} />
            <View style={styles.mainBody}>
                {isFocused ? (
                    <>
                        <View className="bg-[--background-color-bg-rh]" style={styles.marketTypeRow}>
                            <View
                                className="bg-[#00C805]"
                                style={styles.marketTypeTab}
                            >
                                <Text
                                    className="font-medium text-[#000]"
                                    style={styles.marketTypeTabText}
                                >
                                    {t('personal_center_rwa_contract')}
                                </Text>
                            </View>
                            <Pressable
                                className="flex-1 items-center justify-center"
                                style={styles.marketTypeTab}
                                onPress={goCryptoContract}
                            >
                                <Text
                                    className="text-[--color-text-subtle] font-medium"
                                    style={styles.marketTypeTabText}
                                >
                                    {t('personal_center_spot_contract')}
                                </Text>
                            </Pressable>
                        </View>

                        <View style={styles.tradeHistoryRow}>
                            <View style={styles.tradeCol}>
                                <Transaction currentUS={currentUS} splitLayout />
                            </View>
                            <View
                                className="border-l border-[--color-border-line]"
                                style={styles.historyCol}
                            >
                                <Text className="text-[--color-text]" style={styles.historyTitle}>
                                    {t('stonks_trade_history_orders')}
                                </Text>
                                <View style={styles.historyListWrap}>
                                    <OrderHistory compact />
                                </View>
                            </View>
                        </View>

                        <View style={styles.bottomSection}>
                            {bottomRoutes.length > 0 ? (
                                <MainSwipeTabsTabView
                                    tabBarContentContainerStyle={{
                                        paddingHorizontal: proportionalScale(16),
                                    }}
                                    index={activeTabIndex}
                                    routes={bottomRoutes}
                                    onIndexChange={setActiveTabIndex}
                                    renderScene={renderBottomScene}
                                    minHeight={proportionalVerticalScale(260)}
                                    fillHeight
                                    gap={proportionalScale(16)}
                                />
                            ) : null}
                        </View>
                    </>
                ) : null}
            </View>
        </SafeAreaView>
    )
}

export default Stonks100Details
