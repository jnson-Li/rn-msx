import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useIsFocused, useNavigation } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'

import {
    favoriteAdd,
    favoriteCheck,
    favoriteDelete,
    queryUsStocksDetail,
    queryUsStocksList,
    stockLimitOrders,
} from '@/api/us-trade'
import HistoryIcon from '@/assets/icon/trade/HistoryIcon'
import TradeBottomTabs from '@/features/trade/shared/components/TradeBottomTabs'
import TradeSymbolHeader from '@/features/trade/shared/components/TradeSymbolHeader'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { useToast } from '@/hooks/useToast.jsx'
import { useWebSocket } from '@/hooks/useWebSocket'
import { setStonk100ListStore } from '@/store/slices/dealslices'
import { emitter } from '@/utils/bus'
import { proportionalScale } from '@/utils/size-matters'
import CurrentEntrustment from '@/views/stonks100-details-v2/components/CurrentEntrustment'
import CurrentHoldings from '@/views/stonks100-details-v2/components/CurrentHoldings'
import ShareModal from '@/views/stonks100-details-v2/components/ShareModal'
import Transaction from '@/views/stonks100-details-v2/components/Transaction'

export default function SpotTradeView({ symbol }) {
    const dispatch = useDispatch()
    const navigation = useNavigation()
    const isFocused = useIsFocused()
    const { t, i18n } = useTranslation()
    const shareModalRef = useRef(null)

    const { requireLogin } = useRequireLogin()
    const toast = useToast()
    const { myAcctPosList } = useSelector((state) => state.deal)
    const { isLoggedIn, period, theme } = useSelector((state) => state.user)

    const [currentUS, setCurrentUS] = useState({})
    const [quote, setQuote] = useState({})
    const [isFavorite, setIsFavorite] = useState(false)
    const [activeBottomTab, setActiveBottomTab] = useState('entrust')
    const [orderCount, setOrderCount] = useState(0)

    const hasValue = useCallback(
        (value) => value !== undefined && value !== null && value !== '',
        [],
    )

    const { isConnected, connect, send, resetReconnectAttempts } = useWebSocket({
        onMessage: (message) => {
            const hasQuoteFields =
                hasValue(message?.close) ||
                hasValue(message?.change) ||
                hasValue(message?.change_prec)

            if (hasQuoteFields) {
                setQuote((prev) => ({
                    ...prev,
                    ...message,
                }))
            }
            emitter.emit('kline', message)
        },
        onError: (error) => {
            console.error('WebSocket error:', error)
        },
        autoReconnect: true,
        reconnectInterval: 10000,
    })

    const fetchStockDetail = useCallback(async () => {
        if (!symbol) return

        try {
            const res = await queryUsStocksDetail(symbol, { lang: i18n.language })
            if (res?.extra?.code === 0) {
                setCurrentUS(res.data)
                return
            }
        } catch (error) {
            console.warn('[SpotTradeView] fetchStockDetail error:', error)
        }

        setCurrentUS((prev) => (prev?.symbol === symbol ? prev : { symbol }))
    }, [i18n.language, symbol])

    const warmStonksListCache = useCallback(async () => {
        try {
            const res = await queryUsStocksList({ page: 1, pageSize: 260 })
            dispatch(setStonk100ListStore(res?.data?.data ?? []))
        } catch (error) {
            console.warn('[SpotTradeView] warmStonksListCache error:', error)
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

    const fetchFavoriteStatus = useCallback(async () => {
        if (!currentUS?.symbol) return

        try {
            const res = await favoriteCheck({
                symbol: currentUS.symbol,
                type: 1,
            })
            if (res?.extra?.code === 0) {
                setIsFavorite(res.data.is_favorite)
            }
        } catch (error) {
            console.warn('[SpotTradeView] fetchFavoriteStatus error:', error)
        }
    }, [currentUS?.symbol])

    const handleFavoritePress = useCallback(() => {
        requireLogin(
            async () => {
                if (!currentUS?.symbol) return

                if (isFavorite) {
                    setIsFavorite(false)
                    await favoriteDelete({
                        symbol: currentUS.symbol,
                        type: 1,
                    })
                    toast.show({
                        message: t('trade_tutorials_tooltips_remove_from_favorites'),
                        duration: 2000,
                        position: 'center',
                        offset: -20,
                        type: 'success',
                    })
                } else {
                    setIsFavorite(true)
                    await favoriteAdd({
                        symbol: currentUS.symbol,
                        type: 1,
                    })
                    toast.show({
                        message: t('stonks_add_to_favorites'),
                        duration: 2000,
                        position: 'center',
                        offset: -20,
                        type: 'success',
                    })
                }

                fetchFavoriteStatus()
            },
            { stack: 'Stonks100DetailsV2' },
        )
    }, [currentUS?.symbol, fetchFavoriteStatus, isFavorite, requireLogin, t, toast])

    const handleChartPress = useCallback(() => {
        if (!currentUS?.symbol) return
        navigation.navigate('Stonks100ChartDetailsV2', currentUS)
        // navigation.navigate('BottomTabs', {
        //     screen: 'ContractPage',
        //     params: {
        //         mode: 'rwaContract',
        //         symbol: currentUS?.symbol,
        //     },
        // })
    }, [currentUS, navigation])

    const handleSymbolPress = useCallback(() => {
        emitter.emit('OPEN_RWA_SEARCH')
    }, [])

    const getSubscriptionType = useCallback((value = '') => {
        if (value.includes('.HK')) return 2
        if (value.includes('USDT')) return 3
        return 1
    }, [])

    const handleSendSubscribe = useCallback(() => {
        if (!isConnected || !currentUS?.symbol) return

        send({
            action: 'subscribe',
            symbol: `${getSubscriptionType(currentUS.symbol)}_${currentUS.symbol}_${
                period === 'time' ? '1m' : period
            }`,
            marklist: [],
        })
    }, [currentUS?.symbol, getSubscriptionType, isConnected, period, send])

    const handleSendUnsubscribe = useCallback(() => {
        if (!isConnected || !currentUS?.symbol) return

        send({
            action: 'unsubscribe',
            symbol: `${getSubscriptionType(currentUS.symbol)}_${currentUS.symbol}_${
                period === 'time' ? '1m' : period
            }`,
        })
    }, [currentUS?.symbol, getSubscriptionType, isConnected, period, send])

    useEffect(() => {
        fetchStockDetail()
    }, [fetchStockDetail])

    useEffect(() => {
        setIsFavorite(currentUS?.is_favorite || false)
    }, [currentUS?.is_favorite, currentUS?.symbol])

    useEffect(() => {
        fetchFavoriteStatus()
    }, [fetchFavoriteStatus])

    useEffect(() => {
        if (!currentUS?.symbol) {
            setQuote({})
            return
        }

        setQuote({
            close: currentUS?.price,
            change: currentUS?.todaysChange,
            change_prec: currentUS?.todaysChangePerc,
        })
    }, [currentUS?.symbol])

    useEffect(() => {
        if (!isConnected) {
            resetReconnectAttempts()
            connect()
        }

        let isMounted = true
        let timerId = null

        if (isMounted && isFocused) {
            timerId = setTimeout(() => {
                handleSendSubscribe()
            }, 500)
        }

        return () => {
            isMounted = false
            if (timerId) {
                clearTimeout(timerId)
            }
            handleSendUnsubscribe()
        }
    }, [
        currentUS?.symbol,
        connect,
        handleSendSubscribe,
        handleSendUnsubscribe,
        isConnected,
        isFocused,
        period,
        resetReconnectAttempts,
    ])

    useEffect(() => {
        if (!isFocused) return
        warmStonksListCache()
    }, [isFocused, warmStonksListCache])

    useEffect(() => {
        fetchOrderCount()
        emitter.on('DEALS_DONE', fetchOrderCount)
        return () => emitter.off('DEALS_DONE', fetchOrderCount)
    }, [fetchOrderCount])

    const goOrderHistory = useCallback(() => {
        navigation.navigate('Stonks100HistoryOrdersV2', currentUS)
    }, [currentUS, navigation])

    const bottomTabs = useMemo(
        () => [
            {
                key: 'entrust',
                label: `${t('ok_component_okline_trade_settings_show_order_line')} (${orderCount})`,
            },
            {
                key: 'holding',
                label: `${t('stonks_assets_tab_title')} (${myAcctPosList?.length ?? 0})`,
            },
        ],
        [myAcctPosList?.length, orderCount, t],
    )

    const transactionPanel = useMemo(() => <Transaction currentUS={currentUS} />, [currentUS])
    const displaySymbol = currentUS?.symbol ? `${currentUS.symbol}.M/USDT` : undefined
    const displayPrice = hasValue(quote?.close) ? quote.close : currentUS?.price
    const displayChange = hasValue(quote?.change) ? quote.change : currentUS?.todaysChange
    const displayChangePercent = hasValue(quote?.change_prec)
        ? quote.change_prec
        : currentUS?.todaysChangePerc

    const renderBottomContent = useCallback((tabKey) => {
        if (tabKey === 'holding') {
            return <CurrentHoldings shareDialogRef={shareModalRef} />
        }

        return <CurrentEntrustment fillContainer />
    }, [])

    return (
        <View style={styles.container}>
            <TradeSymbolHeader
                displaySymbol={displaySymbol}
                price={displayPrice}
                change={displayChange}
                changePercent={displayChangePercent}
                isFavorite={isFavorite}
                theme={theme}
                onSymbolPress={handleSymbolPress}
                onChartPress={handleChartPress}
                onFavoritePress={handleFavoritePress}
            />
            {transactionPanel}

            <TradeBottomTabs
                tabs={bottomTabs}
                activeKey={activeBottomTab}
                onChange={setActiveBottomTab}
                renderContent={renderBottomContent}
                rightAction={
                    <Pressable onPress={goOrderHistory} hitSlop={8}>
                        <HistoryIcon size={proportionalScale(22)} />
                    </Pressable>
                }
            />

            <ShareModal ref={shareModalRef} />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
})
