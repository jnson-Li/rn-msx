import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import AppText from '@/components/AppText'
import { cancelStockContractOrder, getStockContractLimitOrders } from '@/api/contract'
import { lookupWhitelistConfig } from '@/features/trade/shared/utils/contractV2Whitelist'
import { emitter } from '@/utils/bus'
import { useToast } from '@/hooks/useToast.jsx'
import { ContractInfoHeader } from '@/features/trade/contract/components/ContractInfoHeader'
import ContractHistoryList from './ContractHistoryList'
import { formatContractQtyUnit, formatContractTime } from '../../utils/contractHistoryUtils'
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

const OrderCard = React.memo(function OrderCard({ item, onCancel }) {
    const { t } = useTranslation()
    return (
        <View style={styles.contractRecordCard}>
            <ContractInfoHeader
                position={item}
                style={styles.contractInfoHeader}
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
                rightContent={
                    <Pressable
                        style={styles.cancelButton}
                        className="bg-[--color-background-primary100] flex-row"
                        onPress={() => onCancel?.(item)}
                        hitSlop={8}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.cancelText}
                            fontFamily="medium"
                        >
                            {t('stonks_cancelled_order')}
                        </AppText>
                    </Pressable>
                }
            />
            <View style={styles.gap10}>
                <OrderInfoRow label={t('swaptrade_home_txs_price')} value={item?.price} />
                <OrderInfoRow
                    label={t('stonks_filled_quantity')}
                    value={item?.dealVol ?? item?.filledVol}
                />
                <OrderInfoRow
                    label={`${t('ok_component_okline_onchart_tooltip_order_quantity')} (${formatContractQtyUnit(item)})`}
                    value={item?.vol}
                />
                <OrderInfoRow label={t('stonks_margin')} value={item?.orderMargin} />
                <OrderInfoRow
                    label={t('swaptrade_home_txs_time')}
                    value={formatContractTime(item?.ctime)}
                />
            </View>
        </View>
    )
})

const ContractCurrentOrdersTab = ({ onCountChange }) => {
    const { t } = useTranslation()
    const toast = useToast()
    const cancelOrderClickRef = useRef({})
    const contractV2ConfigBySymbol = useSelector((state) => state.contractWsV2.configBySymbol)

    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)

    const fetchOrders = useCallback(async () => {
        setLoading(true)
        try {
            const res = await getStockContractLimitOrders({ symbol: '', page: 1, pageSize: 100 })
            if (res?.extra?.code !== 0) {
                setOrders([])
                return
            }
            const list = Array.isArray(res?.data) ? res.data : res?.data?.list || []
            setOrders(list)
        } catch (_) {
            setOrders([])
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchOrders()
        emitter.on('DEALS_DONE', fetchOrders)
        return () => emitter.off('DEALS_DONE', fetchOrders)
    }, [fetchOrders])

    useEffect(() => {
        onCountChange?.(orders.length)
    }, [orders, onCountChange])

    const handleCancel = useCallback(
        async (item) => {
            const orderId = item?.id
            const now = Date.now()

            if (orderId && now - (cancelOrderClickRef.current[orderId] ?? 0) < 2000) {
                return
            }

            if (orderId) {
                cancelOrderClickRef.current[orderId] = now
            }

            try {
                const isV2 = !!lookupWhitelistConfig(contractV2ConfigBySymbol, item?.symbol)
                const res = await cancelStockContractOrder({ orderId }, { isV2 })
                if (res?.extra?.code !== 0) {
                    toast.show({ message: res?.extra?.msg, type: 'warning' })
                    return
                }
                toast.show({ message: t('stonks_order_cancelled_successfully'), type: 'success' })
                emitter.emit('DEALS_DONE')
                fetchOrders()
            } catch (error) {
                console.error('[ContractCurrentOrdersTab] cancel order failed:', error)
            }
        },
        [contractV2ConfigBySymbol, fetchOrders, t, toast],
    )

    const renderItem = useCallback(
        ({ item }) => <OrderCard item={item} onCancel={handleCancel} />,
        [handleCancel],
    )
    const keyExtractor = useCallback(
        (item, index) => `${item?.id ?? index}-${item?.ctime ?? index}`,
        [],
    )

    return (
        <ContractHistoryList
            data={orders}
            loading={loading}
            onRefresh={fetchOrders}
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
    cancelButton: {
        borderRadius: scaleUp(4),
        paddingHorizontal: scaleUp(12),
        paddingVertical: scaleUp(2),
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelText: {
        fontSize: scaleUpFont(14),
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

export default ContractCurrentOrdersTab
