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
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'
import CurrentEntrustment from '@/views/spot-details/components/CurrentEntrustment'
import CurrentHoldings from '@/views/spot-details/components/CurrentHoldings'
import Transaction from '@/views/spot-details/components/Transaction'
import ShareModal from '@/components/ShareModal'
import OpeningCountdownPanel from '@/components/OpeningCountdownPanel'
import { useSpotTicker } from '@/views/spot-details/hooks/useSpotTicker'
import { mergeOpeningSeed } from '@/features/opening-countdown'

/**
 * 数字货币现货交易视图（目前仅 MSX）。
 * 复用 spot-details 的下单与持仓/委托内容，顶栏由交易页共享的 TradePageSymbolHeader 负责。
 */
function CryptoSpotTradeView({
    symbol,
    openingSeed,
    onSpotDetailSync,
    onOpeningContentVisibleChange,
}) {
    const navigation = useNavigation()
    const { t, i18n } = useTranslation()
    const shareModalRef = useRef(null)

    const tradeSymbol = symbol || CRYPTO_SPOT_FIXED_SYMBOL
    const spotTicker = useSpotTicker(tradeSymbol)

    const { myAcctPosList } = useSelector((state) => state.deal)
    const { isLoggedIn } = useSelector((state) => state.user)

    const [currentUS, setCurrentUS] = useState(() =>
        mergeOpeningSeed({ symbol: tradeSymbol }, openingSeed),
    )
    const [activeBottomTab, setActiveBottomTab] = useState('entrust')
    const [orderCount, setOrderCount] = useState(0)

    const fetchStockDetail = useCallback(async () => {
        if (!tradeSymbol) return

        try {
            const res = await queryUsStocksDetail(tradeSymbol, { lang: i18n.language })
            if (res?.extra?.code === 0) {
                // 详情优先；缺开盘字段时用路由种子补齐，避免闪下单区，也不丢详情其它字段
                const merged = {
                    ...mergeOpeningSeed(res.data, openingSeed),
                    __httpDetailReady: true,
                }
                setCurrentUS(merged)
                // 仅 HTTP 成功后同步顶栏，避免种子/WS 提前揭开价格骨架
                onSpotDetailSync?.(merged)
                return
            }
        } catch (error) {
            console.warn('[CryptoSpotTradeView] fetchStockDetail error:', error)
        }

        setCurrentUS((prev) =>
            prev?.symbol === tradeSymbol
                ? prev
                : mergeOpeningSeed({ symbol: tradeSymbol }, openingSeed),
        )
    }, [i18n.language, onSpotDetailSync, openingSeed, tradeSymbol])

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

    const handleOrderCountChange = useCallback((count) => {
        setOrderCount(count)
    }, [])

    useEffect(() => {
        fetchStockDetail()
    }, [fetchStockDetail])

    // 换币时用种子占位；同币种仅在有有效种子时补开盘字段，绝不整对象覆盖已拉到的详情
    useEffect(() => {
        setCurrentUS((prev) => {
            if (prev?.symbol !== tradeSymbol) {
                return mergeOpeningSeed({ symbol: tradeSymbol }, openingSeed)
            }
            const hasSeed =
                openingSeed?.openStatus != null ||
                openingSeed?.openTime != null ||
                openingSeed?.open_status != null ||
                openingSeed?.open_time != null
            if (!hasSeed) return prev
            return mergeOpeningSeed(prev, openingSeed)
        })
    }, [tradeSymbol, openingSeed])

    // 换币/卸载时清空顶栏详情，等新 HTTP 回来再揭骨架
    useEffect(() => {
        onSpotDetailSync?.(null)
        return () => onSpotDetailSync?.(null)
    }, [onSpotDetailSync, tradeSymbol])
    useEffect(() => {
        // 委托列表挂载时以列表回调为准；切到资产 tab 时仍靠事件刷新数量
        fetchOrderCount()
        const onDealsDone = () => {
            if (activeBottomTab !== 'entrust') {
                fetchOrderCount()
            }
        }
        emitter.on('DEALS_DONE', onDealsDone)
        return () => emitter.off('DEALS_DONE', onDealsDone)
    }, [activeBottomTab, fetchOrderCount])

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
                label: `${t('stonks_assets_tab_title')} ${cryptoHoldingCount > 0 ? `(${cryptoHoldingCount})` : ''}`,
            },
        ],
        [cryptoHoldingCount, orderCount, t],
    )

    const transactionPanel = useMemo(() => <Transaction currentUS={currentUS} />, [currentUS])

    const renderBottomContent = useCallback(
        (tabKey) => {
            if (tabKey === 'holding') {
                return (
                    <CurrentHoldings
                        shareDialogRef={shareModalRef}
                        chartNavigationMode="navigate"
                    />
                )
            }

            return (
                <CurrentEntrustment
                    fillContainer
                    chartNavigationMode="navigate"
                    source="crypto"
                    onOrderCountChange={handleOrderCountChange}
                />
            )
        },
        [handleOrderCountChange],
    )

    return (
        <View style={styles.container}>
            <OpeningCountdownPanel
                mode="cryptoSpot"
                source={currentUS}
                openTime={
                    currentUS?.__httpDetailReady
                        ? (currentUS?.open_time ?? currentUS?.openTime)
                        : (currentUS?.open_time ??
                          currentUS?.openTime ??
                          openingSeed?.open_time ??
                          openingSeed?.openTime)
                }
                openStatus={
                    currentUS?.__httpDetailReady
                        ? (currentUS?.open_status ?? currentUS?.openStatus)
                        : (currentUS?.open_status ??
                          currentUS?.openStatus ??
                          openingSeed?.open_status ??
                          openingSeed?.openStatus)
                }
                ticker={spotTicker}
                tickerPrice={spotTicker?.latestPrice}
                symbol={currentUS?.symbol || tradeSymbol}
                icons={currentUS?.icons}
                product={currentUS?.product ?? 3}
                style={styles.countdownPanel}
                onContentVisibleChange={onOpeningContentVisibleChange}
            >
                {transactionPanel}
            </OpeningCountdownPanel>

            <TradeBottomTabs
                tabs={bottomTabs}
                activeKey={activeBottomTab}
                onChange={setActiveBottomTab}
                keepMounted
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
    countdownPanel: {
        minHeight: proportionalVerticalScale(280),
        paddingVertical: proportionalVerticalScale(40),
    },
})

export default memo(CryptoSpotTradeView)
