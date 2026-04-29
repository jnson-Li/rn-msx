import React, { useCallback, useEffect, useState } from 'react'
import { View, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import { cancelStockContractOrder, getStockContractLimitOrders } from '@/api/contract'
import { emitter } from '@/utils/bus'
import { useToast } from '@/hooks/useToast.jsx'
import ContractHistoryList from './ContractHistoryList'
import ContractRecordCard from './ContractRecordCard'
import useContractHistoryPagination from '../../hooks/useContractHistoryPagination'
import {
    formatContractAction,
    formatContractQtyUnit,
    formatContractSymbol,
    formatContractTime,
    getContractActionColor,
} from '../../utils/contractHistoryUtils'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const ContractCurrentOrdersTab = () => {
    const { t } = useTranslation()
    const toast = useToast()
    const [cancellingId, setCancellingId] = useState(null)

    const fetchOrdersPage = useCallback(async ({ page, pageSize }) => {
        const res = await getStockContractLimitOrders({ symbol: '', page, pageSize })
        if (res?.extra?.code !== 0) return []
        return Array.isArray(res?.data) ? res.data : res?.data?.list || []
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

    const handleCancel = useCallback(
        async (item) => {
            setCancellingId(item.id)
            try {
                const res = await cancelStockContractOrder({ orderId: item.id })
                if (res?.extra?.code !== 0) {
                    toast.show({ message: res?.extra?.msg, type: 'warning' })
                    return
                }
                toast.show({ message: t('stonks_order_cancelled_successfully'), type: 'success' })
                emitter.emit('DEALS_DONE')
                onRefresh()
            } catch (_) {
                toast.show({ message: t('stonks_cancel_failed'), type: 'error' })
            } finally {
                setCancellingId(null)
            }
        },
        [onRefresh, t, toast],
    )

    return (
        <ContractHistoryList
            data={orders}
            loading={refreshing}
            loadingMore={loadingMore}
            onRefresh={onRefresh}
            onEndReached={onEndReached}
            emptyText={t('stonks_new_rwa_no_commission_order')}
            keyExtractor={(item, index) => String(item?.id ?? index)}
            renderItem={({ item }) => {
                const actionText = formatContractAction(item, t)
                return (
                    <ContractRecordCard
                        titleLeft={
                            <>
                                <View
                                    className={`bg-[${getContractActionColor(item)}]`}
                                    style={styles.actionTag}
                                >
                                    <AppText
                                        className="text-[#fff]"
                                        style={styles.actionTagText}
                                        fontFamily="medium"
                                    >
                                        {actionText}
                                    </AppText>
                                </View>
                                <AppText
                                    className="text-[--color-text]"
                                    style={styles.symbolText}
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    {formatContractSymbol(item)}
                                </AppText>
                            </>
                        }
                        action={{
                            label: t('stonks_cancel_order'),
                            disabled: cancellingId === item?.id,
                            onPress: () => handleCancel(item),
                        }}
                        rows={[
                            { label: t('stonks_price_label'), value: item?.price ?? '--' },
                            {
                                label: t('stonks_filled_qty'),
                                value: item?.dealVol ?? item?.filledVol ?? '--',
                            },
                            {
                                label: `${t('stonks_order_qty')} (${formatContractQtyUnit(item)})`,
                                value: item?.vol ?? '--',
                            },
                            { label: t('stonks_margin'), value: item?.orderMargin ?? '--' },
                            {
                                label: t('stonks_time_label'),
                                value: formatContractTime(item?.ctime),
                            },
                        ]}
                    />
                )
            }}
        />
    )
}

const styles = StyleSheet.create({
    actionTag: {
        borderRadius: proportionalScale(4),
        paddingHorizontal: proportionalScale(4),
        paddingVertical: proportionalVerticalScale(1),
    },
    actionTagText: {
        fontSize: proportionalFontScale(12),
    },
    symbolText: {
        fontSize: proportionalFontScale(15),
    },
})

export default ContractCurrentOrdersTab
