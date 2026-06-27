import React, { useCallback, useEffect, useMemo, useRef, useState, memo } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import { queryUsStocksDetail, stockLimitOrders } from '@/api/us-trade'
import HistoryIcon from '@/assets/icon/trade/HistoryIcon'
import TradeBottomTabs from '@/features/trade/shared/components/TradeBottomTabs'
import { CRYPTO_SPOT_FIXED_SYMBOL } from '@/features/trade/shared/constants/tradeModes'
import { emitter } from '@/utils/bus'
import { proportionalScale } from '@/utils/size-matters'
import CurrentEntrustment from '@/views/spot-details/components/CurrentEntrustment'
import CurrentHoldings from '@/views/spot-details/components/CurrentHoldings'
import Transaction from '@/views/spot-details/components/Transaction'
import ShareModal from '@/components/ShareModal'

/**
 * 数字货币现货交易视图（目前仅 MSX）。
 * 复用 spot-details 的下单与持仓/委托内容，顶栏由交易页共享的 TradePageSymbolHeader 负责。
 */
function CryptoSpotTradeView({ symbol, onSpotDetailSync }) {
    const navigation = useNavigation()
    const { t, i18n } = useTranslation()
    const shareModalRef = useRef(null)

    const tradeSymbol = symbol || CRYPTO_SPOT_FIXED_SYMBOL

    const { myAcctPosList } = useSelector((state) => state.deal)
    const { isLoggedIn } = useSelector((state) => state.user)

    const [currentUS, setCurrentUS] = useState({ symbol: tradeSymbol })
    const [activeBottomTab, setActiveBottomTab] = useState('entrust')
    const [orderCount, setOrderCount] = useState(0)

    const fetchStockDetail = useCallback(async () => {
        if (!tradeSymbol) return

        try {
            const res = await queryUsStocksDetail(tradeSymbol, { lang: i18n.language })
            if (res?.extra?.code === 0) {
                setCurrentUS(res.data)
                return
            }
        } catch (error) {
            console.warn('[CryptoSpotTradeView] fetchStockDetail error:', error)
        }

        setCurrentUS((prev) => (prev?.symbol === tradeSymbol ? prev : { symbol: tradeSymbol }))
    }, [i18n.language, tradeSymbol])

    const fetchOrderCount = useCallback(async () => {
        if (!isLoggedIn) {
            setOrderCount(0)
            return
        }

        try {
            const res = await stockLimitOrders({ symbol: '', userId: 1 })
            if (res?.extra?.code === 0) {
                // 加密货币当前委托内容只保留 USDT、MSX，数量需同步过滤，避免与内容对不上
                const list = Array.isArray(res.data)
                    ? res.data.filter((item) => item?.symbol === 'USDT' || item?.symbol === 'MSX')
                    : []
                setOrderCount(list.length)
            }
        } catch (_) {}
    }, [isLoggedIn])

    useEffect(() => {
        fetchStockDetail()
    }, [fetchStockDetail])

    useEffect(() => {
        if (!tradeSymbol) {
            onSpotDetailSync?.(null)
            return
        }
        if (currentUS?.symbol === tradeSymbol) {
            onSpotDetailSync?.(currentUS)
        }
    }, [currentUS, onSpotDetailSync, tradeSymbol])

    useEffect(() => {
        fetchOrderCount()
        emitter.on('DEALS_DONE', fetchOrderCount)
        return () => emitter.off('DEALS_DONE', fetchOrderCount)
    }, [fetchOrderCount])

    const goOrderHistory = useCallback(() => {
        navigation.navigate('TradeOrders', { marketType: 'spot', source: 'crypto' })
    }, [navigation])

    // 加密货币持仓内容只保留 USDT 和 MSX，数量需同步过滤，避免与内容对不上
    const cryptoHoldingCount = useMemo(
        () =>
            (myAcctPosList || []).filter(
                (item) => item?.symbol === 'USDT' || item?.symbol === 'MSX',
            ).length,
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
                label: `${t('stonks_assets_tab_title')} (${cryptoHoldingCount})`,
            },
        ],
        [cryptoHoldingCount, orderCount, t],
    )

    const transactionPanel = useMemo(() => <Transaction currentUS={currentUS} />, [currentUS])

    const renderBottomContent = useCallback((tabKey) => {
        if (tabKey === 'holding') {
            return <CurrentHoldings shareDialogRef={shareModalRef} chartNavigationMode="navigate" />
        }

        return <CurrentEntrustment fillContainer chartNavigationMode="navigate" source="crypto" />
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

export default memo(CryptoSpotTradeView)
