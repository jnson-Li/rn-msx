import React, { useCallback, useEffect } from 'react'
import { View, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import { getStockContractHistoryEntrust } from '@/api/contract'
import { emitter } from '@/utils/bus'
import ContractHistoryList from './ContractHistoryList'
import useContractHistoryPagination from '../../hooks/useContractHistoryPagination'
import { ContractInfoHeader } from '@/features/trade/contract/components/ContractInfoHeader'
import { formatContractTime } from '../../utils/contractHistoryUtils'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

function OrderInfoRow({ label, value }) {
    return (
        <View style={styles.orderInfoRow}>
            <AppText
                className="text-[--color-text-subtle]"
                style={styles.valueText}
                fontFamily="regular"
            >
                {label}
            </AppText>
            <AppText
                className="text-[--color-text]"
                style={styles.valueText}
                fontFamily="medium"
                useFontForAllLanguages
            >
                {value || '--'}
            </AppText>
        </View>
    )
}

const OrderHistoryCard = React.memo(({ item }) => {
    const { t } = useTranslation()

    const statusKey = {
        0: t('stonks_initialization'),
        1: t('stonks_create'),
        2: t('stonks_filled'),
        3: t('stonks_partially_filled'),
        4: t('swaptrade_list_colored_canceled'),
        5: t('swaptrade_list_colored_canceling'),
        6: t('swaptrade_orders_text_details_expired'),
    }

    return (
        <View style={styles.contractRecordCard}>
            <ContractInfoHeader
                position={item}
                label={`${item.openFlag == 1 ? t('stonks_open') : t('stonks_close')}${item.longFlag == 1 ? t('stonks_open_long') : t('stonks_open_short')}`}
                directionTagClassName={
                    item.openFlag === 1
                        ? item.longFlag === 1
                            ? 'bg-[--color-text-up]'
                            : 'bg-[--color-text-down]'
                        : item.longFlag === 1
                          ? 'bg-[--color-text-down]'
                          : 'bg-[--color-text-up]'
                }
                style={styles.contractInfoHeader}
                rightContent={
                    <AppText
                        className={`${item.status == 2 ? 'text-[--color-text-up]' : 'text-[--color-text-subtle]'}`}
                        style={styles.statusText}
                        fontFamily="medium"
                    >
                        {statusKey[item.status]}
                    </AppText>
                }
            />
            <View className="flex-col" style={styles.gap10}>
                <OrderInfoRow label={t('stonks_filled_quantity')} value={item?.filledVol} />
                <OrderInfoRow
                    label={t('ok_component_okline_onchart_tooltip_order_quantity')}
                    value={item?.vol}
                />
                <OrderInfoRow
                    label={t('commonall_enterfield_title_type')}
                    value={
                        Number(item?.triggerType) === 2 ? t('stonks_take_profit_order') : 
                        Number(item?.triggerType) === 3 ? t('stonks_stop_loss_order') : 
                        Number(item?.orderType) === 1 ? t('stonks_limit_order') : t('stonks_market_order')
                    }
                />
                <OrderInfoRow label={t('swaptrade_home_txs_price')} value={item?.avgPrice} />
                <OrderInfoRow
                    label={t('swaptrade_home_txs_time')}
                    value={formatContractTime(item?.ctime)}
                />
            </View>
        </View>
    )
})

const ContractHistoryOrdersTab = () => {
    const { t } = useTranslation()

    const fetchOrdersPage = useCallback(async ({ page, pageSize }) => {
        const res = await getStockContractHistoryEntrust({
            symbol: '',
            PageIndex: page,
            PageSize: pageSize,
        })
        if (res?.extra?.code !== 0) return []
        return Array.isArray(res?.data?.list) ? res.data.list : []
    }, [])

    const {
        data: orders,
        refreshing,
        loadingMore,
        onRefresh,
        onEndReached,
    } = useContractHistoryPagination(fetchOrdersPage)

    useEffect(() => {
        onRefresh()
        emitter.on('DEALS_DONE', onRefresh)
        return () => emitter.off('DEALS_DONE', onRefresh)
    }, [onRefresh])

    const renderItem = useCallback(({ item }) => <OrderHistoryCard item={item} />, [])
    const keyExtractor = useCallback(
        (item, index) => `${item?.id ?? index}-${item?.ctime ?? index}`,
        [],
    )

    return (
        <ContractHistoryList
            data={orders}
            loading={refreshing}
            loadingMore={loadingMore}
            onRefresh={onRefresh}
            onEndReached={onEndReached}
            emptyText={t('stonks_new_rwa_no_commission_order')}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
        />
    )
}

const styles = StyleSheet.create({
    contractRecordCard: {
        marginBottom: scaleUp(20),
    },
    contractInfoHeader: {
        marginTop: scaleUp(20),
        marginBottom: scaleUp(20),
    },
    statusText: {
        fontSize: scaleUp(12),
    },
    orderInfoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    valueText: {
        fontSize: scaleUpFont(14),
    },
    gap10: {
        gap: scaleUp(10),
    },
})

export default ContractHistoryOrdersTab
