import React, { useCallback, useEffect } from 'react'
import { View, StyleSheet, Pressable } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import { getStockContractHistoryOrders } from '@/api/contract'
import { emitter } from '@/utils/bus'
import ContractHistoryList from './ContractHistoryList'
import useContractHistoryPagination from '../../hooks/useContractHistoryPagination'
import { ContractInfoHeader } from '@/features/trade/contract/components/ContractInfoHeader'
import { formatContractQtyUnit, formatContractTime } from '../../utils/contractHistoryUtils'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'
import { truncateDecimalTrimZero } from '@/utils/utils'
import { RightIcon2 } from '@/assets/icon'

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

function getPnlColorClass(value) {
    const num = parseFloat(value)
    if (isNaN(num) || num === 0) return 'text-[--color-text]'
    return num > 0 ? 'text-[--color-text-up]' : 'text-[--color-text-down]'
}

function formatPnl(value) {
    if (value === undefined || value === null || value === '') return '--'
    const num = parseFloat(value)
    if (isNaN(num)) return '--'
    // 直接展示
    return num > 0 ? `+${value}` : String(value)
    // return num > 0
    //     ? `+${truncateDecimalTrimZero(value, 2, true)}`
    //     : String(truncateDecimalTrimZero(value, 2, true))
}

function OrderInfoRow({ label, value, valueClassName }) {
    return (
        <View style={styles.orderInfoRow}>
            <AppText
                className="text-[--color-text-subtle]"
                style={styles.labelText}
                fontFamily="regular"
            >
                {label}
            </AppText>
            <AppText
                className={valueClassName || 'text-[--color-text]'}
                style={styles.valueText}
                fontFamily="medium"
                useFontForAllLanguages
            >
                {value || '--'}
            </AppText>
        </View>
    )
}

const TradeHistoryCard = React.memo(({ item }) => {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const unit = formatContractQtyUnit(item)

    return (
        <View style={styles.card}>
            <ContractInfoHeader
                position={item}
                label={`${item.openFlag === 1 ? t('stonks_open') : t('stonks_close')}${item.longFlag === 1 ? t('stonks_open_long') : t('stonks_open_short')}`}
                directionTagClassName={
                    item.openFlag === 1
                        ? item.longFlag === 1
                            ? 'bg-[--color-text-up]'
                            : 'bg-[--color-text-down]'
                        : item.longFlag === 1
                          ? 'bg-[--color-text-down]'
                          : 'bg-[--color-text-up]'
                }
                style={styles.cardHeader}
                rightContent={
                    <Pressable
                        hitSlop={{
                            top: scaleUp(10),
                            bottom: scaleUp(10),
                            left: scaleUp(10),
                            right: scaleUp(10),
                        }}
                        onPress={() => navigation.navigate('ContractOrderDetail', { ...item })}
                    >
                        <RightIcon2 />
                    </Pressable>
                }
            />
            <View style={styles.cardGap}>
                <OrderInfoRow label={t('xcard_order_id')} value={item?.orderNo ?? '--'} />
                <OrderInfoRow
                    label={t('stonks_avg_trade_price')}
                    value={Number(item?.orderType) === 1 ? item?.price : item.avgPrice}
                />
                <OrderInfoRow
                    label={t('commonall_enterfield_title_type')}
                    value={
                        Number(item?.triggerType) === 2
                            ? t('stonks_take_profit_order')
                            : Number(item?.triggerType) === 3
                              ? t('stonks_stop_loss_order')
                              : Number(item?.orderType) === 1
                                ? t('stonks_limit_order')
                                : t('stonks_market_order')
                    }
                />
                <OrderInfoRow
                    label={`${t('ok_component_okline_onchart_tooltip_order_quantity')} (${unit})`}
                    value={item?.vol ?? '--'}
                />
                <OrderInfoRow
                    label={`${t('commonall_column_tab_fees')} (USDT)`}
                    value={item?.realFee ?? '--'}
                />
                <OrderInfoRow
                    label={`${t('stonks_realized_pnls')} (USDT)`}
                    value={formatPnl(item?.realPnl)}
                    valueClassName={getPnlColorClass(item?.realPnl)}
                />
                <OrderInfoRow
                    label={t('swaptrade_home_txs_time')}
                    value={formatContractTime(item?.tradedTime || item?.ctime)}
                />
            </View>
        </View>
    )
})

const ContractTradeHistoryTab = () => {
    const { t } = useTranslation()

    const fetchTradesPage = useCallback(async ({ page, pageSize }) => {
        const res = await getStockContractHistoryOrders({
            symbol: '',
            PageIndex: page,
            PageSize: pageSize,
        })
        if (res?.extra?.code !== 0) return []
        return Array.isArray(res?.data?.list) ? res.data.list : []
    }, [])

    const {
        data: trades,
        refreshing,
        loadingMore,
        onRefresh,
        onEndReached,
    } = useContractHistoryPagination(fetchTradesPage)

    useEffect(() => {
        onRefresh()
        emitter.on('DEALS_DONE', onRefresh)
        return () => emitter.off('DEALS_DONE', onRefresh)
    }, [onRefresh])

    const renderItem = useCallback(({ item }) => <TradeHistoryCard item={item} />, [])
    const keyExtractor = useCallback(
        (item, index) => `${item?.id ?? index}-${item?.tradedTime ?? index}`,
        [],
    )

    return (
        <ContractHistoryList
            data={trades}
            loading={refreshing}
            loadingMore={loadingMore}
            onRefresh={onRefresh}
            onEndReached={onEndReached}
            emptyText={t('common_no_related_data')}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
        />
    )
}

const styles = StyleSheet.create({
    card: {
        marginBottom: scaleUp(20),
    },
    cardHeader: {
        marginTop: scaleUp(20),
        marginBottom: scaleUp(20),
    },
    cardGap: {
        gap: scaleUp(10),
    },
    orderInfoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    labelText: {
        fontSize: scaleUpFont(14),
    },
    valueText: {
        fontSize: scaleUpFont(14),
    },
})

export default ContractTradeHistoryTab
