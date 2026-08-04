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
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'
import CurrentEntrustment from '@/views/stonks100-details-v2/components/CurrentEntrustment'
import CurrentHoldings from '@/views/stonks100-details-v2/components/CurrentHoldings'
import ShareModal from '@/components/ShareModal'
import OpeningCountdownPanel from '@/components/OpeningCountdownPanel'
import Transaction from '@/views/stonks100-details-v2/components/Transaction'
import { useTradeMarketRealtime } from '@/features/trade/shared/context/TradeRealtimeContext'
import { mergeOpeningSeed } from '@/features/opening-countdown'

function SpotTradeView({ symbol, openingSeed, onSpotDetailSync, onOpeningContentVisibleChange }) {
    const dispatch = useDispatch()
    const navigation = useNavigation()
    const isFocused = useIsFocused()
    const { t, i18n } = useTranslation()
    const shareModalRef = useRef(null)
    const { market } = useTradeMarketRealtime()

    const { myAcctPosList } = useSelector((state) => state.deal)
    const { isLoggedIn } = useSelector((state) => state.user)

    const [currentUS, setCurrentUS] = useState(() =>
        mergeOpeningSeed({ symbol }, openingSeed),
    )
    const [activeBottomTab, setActiveBottomTab] = useState('entrust')
    const [orderCount, setOrderCount] = useState(0)

    const fetchStockDetail = useCallback(async () => {
        if (!symbol) return

        try {
            const res = await queryUsStocksDetail(symbol, { lang: i18n.language })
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
            console.warn('[SpotTradeView] fetchStockDetail error:', error)
        }

        setCurrentUS((prev) =>
            prev?.symbol === symbol ? prev : mergeOpeningSeed({ symbol }, openingSeed),
        )
    }, [i18n.language, onSpotDetailSync, openingSeed, symbol])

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

    // 换币时用种子占位；同币种仅在有有效种子时补开盘字段，绝不整对象覆盖已拉到的详情
    useEffect(() => {
        setCurrentUS((prev) => {
            if (prev?.symbol !== symbol) {
                return mergeOpeningSeed({ symbol }, openingSeed)
            }
            const hasSeed =
                openingSeed?.openStatus != null ||
                openingSeed?.openTime != null ||
                openingSeed?.open_status != null ||
                openingSeed?.open_time != null
            if (!hasSeed) return prev
            return mergeOpeningSeed(prev, openingSeed)
        })
    }, [symbol, openingSeed])

    // 换币/卸载时清空顶栏详情，等新 HTTP 回来再揭骨架
    useEffect(() => {
        onSpotDetailSync?.(null)
        return () => onSpotDetailSync?.(null)
    }, [onSpotDetailSync, symbol])
    useEffect(() => {
        if (!isFocused) return
        warmStonksListCache()
    }, [isFocused, warmStonksListCache])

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

    const handleOrderCountChange = useCallback((count) => {
        setOrderCount(count)
    }, [])

    const renderBottomContent = useCallback(
        (tabKey) => {
            if (tabKey === 'holding') {
                return <CurrentHoldings shareDialogRef={shareModalRef} />
            }

            return (
                <CurrentEntrustment
                    fillContainer
                    chartNavigationMode="navigate"
                    source="spot"
                    onOrderCountChange={handleOrderCountChange}
                />
            )
        },
        [handleOrderCountChange],
    )

    return (
        <View style={styles.container}>
            <OpeningCountdownPanel
                mode="spot"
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
                ticker={market}
                tickerPrice={market?.latestPrice}
                symbol={currentUS?.symbol || symbol}
                icons={currentUS?.icons}
                product={currentUS?.product ?? 1}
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

export default memo(SpotTradeView)
