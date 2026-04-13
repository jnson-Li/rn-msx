import { View, StyleSheet } from 'react-native'
import { useState, useEffect, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { useIsFocused } from '@react-navigation/native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useDispatch } from 'react-redux'

import MainSwipeTabsTabView from '@/components/market/MainSwipeTabsTabView'
import { queryUsStocksDetail, queryUsStocksList } from '@/api/us-trade.js'
import Transaction from '@/views/stonks100-details/components/Transaction'
import CurrentEntrustment from '@/views/stonks100-details/components/CurrentEntrustment'
import OrderHistory from '@/views/stonks100-details/components/OrderHistory'
import CurrentHoldings from '@/views/stonks100-details/components/CurrentHoldings'
import RenderSummaryContent from './components/RenderSummaryContent'
import DetailHeader from './components/DetailHeader'
import DetailTopBar from './components/DetailTopBar'
import { setStonk100ListStore } from '@/store/slices/dealslices'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

const styles = StyleSheet.create({
    safeArea: {
        paddingTop: proportionalVerticalScale(16),
    },
    tabViewContainer: {
        flex: 1,
    },
    sceneContainer: {
        height: '100%',
    },
})

const Stonks100Details = ({ route }) => {
    const detailInfo = route?.params?.params || route?.params || {}
    const { t, i18n } = useTranslation()
    const isFocused = useIsFocused()
    const dispatch = useDispatch()
    const [currentUS, setCurrentUS] = useState({})
    const [activeTabIndex, setActiveTabIndex] = useState(0)
    // console.log('[ index---Stonks100Details ] >', detailInfo, currentUS)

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
                // console.log('[ res.data个股详情 ] >', res.data)
                setCurrentUS(res.data)
                return true
            }
            return false
        } catch (error) {
            console.error('Error fetching stock details:', error)
            return false
        } finally {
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
        console.log('[ detailInfo ]', detailInfo, '< [ detailInfo] ] >')
        if (detailInfo && typeof detailInfo === 'object') {
            if (Object.keys(detailInfo)?.length > 1) {
                setCurrentUS(detailInfo)
                return
            } else if (Object.keys(detailInfo)?.length == 1 && detailInfo.symbol) {
                const res = await getStockDetail()
                if (res) return
            }
        }
        // if (stonkList[0]) {
        //     setCurrentUS(stonkList[0])
        //     return
        // }
        await getStock()
    }

    useEffect(() => {
        fetchData()
    }, [detailInfo?.symbol])

    useEffect(() => {
        if (!isFocused) return
        warmStonksListCache()
    }, [isFocused, warmStonksListCache])

    const routes = useMemo(() => {
        return [
            {
                key: 'trade',
                title: t('commonall_enterfield_btn_trade'),
            },
            {
                key: 'holdings',
                title: t('stonks_my_token'),
            },
            {
                key: 'entrustment',
                title: t('ok_component_okline_trade_settings_show_order_line'),
            },
            {
                key: 'history',
                title: t('stonks_trade_history_orders'),
            },
            {
                key: 'summary',
                title: t('stonks_summary'),
            },
        ]
    }, [t, i18n.language])

    useEffect(() => {
        if (activeTabIndex >= routes.length) {
            setActiveTabIndex(0)
        }
    }, [activeTabIndex, routes.length])

    const renderScene = useCallback(
        ({ route }) => {
            switch (route.key) {
                case 'trade':
                    return (
                        <View style={styles.sceneContainer}>
                            <Transaction currentUS={currentUS} />
                        </View>
                    )
                case 'holdings':
                    return (
                        <View style={styles.sceneContainer}>
                            <CurrentHoldings />
                        </View>
                    )
                case 'entrustment':
                    return (
                        <View style={styles.sceneContainer}>
                            <CurrentEntrustment />
                        </View>
                    )
                case 'history':
                    return (
                        <View style={styles.sceneContainer}>
                            <OrderHistory />
                        </View>
                    )
                case 'summary':
                    return (
                        <View style={styles.sceneContainer}>
                            <RenderSummaryContent symbol={currentUS?.symbol} />
                        </View>
                    )
                default:
                    return null
            }
        },
        [currentUS],
    )

    return (
        <SafeAreaView
            edges={['top', 'bottom']}
            className="flex-1 bg-[--bg-color]"
            style={styles.safeArea}
        >
            {/* <DetailTopBar currentUS={currentUS} detailInfo={detailInfo} /> */}
            <DetailHeader currentUS={currentUS} />
            <View style={styles.tabViewContainer}>
                {isFocused && routes.length > 0 ? (
                    <MainSwipeTabsTabView
                        tabBarContentContainerStyle={{
                            paddingHorizontal: proportionalScale(16),
                        }}
                        index={activeTabIndex}
                        routes={routes}
                        onIndexChange={setActiveTabIndex}
                        renderScene={renderScene}
                        minHeight={proportionalVerticalScale(420)}
                        fillHeight
                        gap={proportionalScale(16)}
                    />
                ) : null}
            </View>
        </SafeAreaView>
    )
}

export default Stonks100Details
