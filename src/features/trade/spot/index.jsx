import React, { useCallback, useEffect, useMemo, useRef, useState, memo } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useIsFocused, useNavigation } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'

import { queryUsStocksDetail, queryUsStocksList, stockLimitOrders } from '@/api/us-trade'
import HistoryIcon from '@/assets/icon/trade/HistoryIcon'
import TradeBottomTabs from '@/features/trade/shared/components/TradeBottomTabs'
import { setStonk100ListStore } from '@/store/slices/dealslices'
import { emitter } from '@/utils/bus'
import { proportionalScale } from '@/utils/size-matters'
import CurrentEntrustment from '@/views/stonks100-details-v2/components/CurrentEntrustment'
import CurrentHoldings from '@/views/stonks100-details-v2/components/CurrentHoldings'
import ShareModal from '@/components/ShareModal'
import Transaction from '@/views/stonks100-details-v2/components/Transaction'

function SpotTradeView({ symbol, onSpotDetailSync }) {
    const dispatch = useDispatch()
    const navigation = useNavigation()
    const isFocused = useIsFocused()
    const { t, i18n } = useTranslation()
    const shareModalRef = useRef(null)

    const { myAcctPosList } = useSelector((state) => state.deal)
    const { isLoggedIn } = useSelector((state) => state.user)

    const [currentUS, setCurrentUS] = useState({})
    const [activeBottomTab, setActiveBottomTab] = useState('entrust')
    const [orderCount, setOrderCount] = useState(0)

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
                // 现货当前委托内容会过滤掉 MSX，数量需同步过滤，避免与内容对不上
                const list = Array.isArray(res.data)
                    ? res.data.filter((item) => item?.symbol !== 'MSX')
                    : []
                setOrderCount(list.length)
            }
        } catch (_) {}
    }, [isLoggedIn])

    useEffect(() => {
        fetchStockDetail()
    }, [fetchStockDetail])

    useEffect(() => {
        if (!symbol) {
            onSpotDetailSync?.(null)
            return
        }
        if (currentUS?.symbol === symbol) {
            onSpotDetailSync?.(currentUS)
        }
    }, [currentUS, onSpotDetailSync, symbol])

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
        navigation.navigate('TradeOrders', { marketType: 'spot', source: 'spot' })
    }, [navigation])

    // 现货持仓内容会过滤掉 MSX，数量需同步过滤，避免与内容对不上
    const spotHoldingCount = useMemo(
        () => (myAcctPosList || []).filter((item) => item?.symbol !== 'MSX').length,
        [myAcctPosList],
    )

    const bottomTabs = useMemo(
        () => [
            {
                key: 'entrust',
                label: `${t('ok_component_okline_trade_settings_show_order_line')} (${orderCount})`,
            },
            {
                key: 'holding',
                label: `${t('stonks_assets_tab_title')} (${spotHoldingCount})`,
            },
        ],
        [spotHoldingCount, orderCount, t],
    )

    const transactionPanel = useMemo(() => <Transaction currentUS={currentUS} />, [currentUS])

    const renderBottomContent = useCallback((tabKey) => {
        if (tabKey === 'holding') {
            return <CurrentHoldings shareDialogRef={shareModalRef} />
        }

        return <CurrentEntrustment fillContainer chartNavigationMode="navigate" source="spot" />
    }, [])

    return (
        <View style={styles.container}>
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

export default memo(SpotTradeView)
