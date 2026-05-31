import React, { useCallback, useEffect } from 'react'
import { View, StyleSheet } from 'react-native'
import AppText from '@/components/AppText'
import { useTranslation } from 'react-i18next'
import { getUserFundingRateRecords } from '@/api/contract'
import ContractHistoryList from './ContractHistoryList'
import { formatContractTime } from '../../utils/contractHistoryUtils'
import useContractHistoryPagination from '../../hooks/useContractHistoryPagination'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

function formatFundingRateSymbol(symbol) {
    if (!symbol) return undefined
    return String(symbol).includes('USDT') ? symbol : `${symbol}USDT`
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

const FundingRateCard = React.memo(({ item }) => {
    const { t, i18n } = useTranslation()
    const amount = Number(item?.fundAmt || 0)
    const isEnglish = /^en\b/i.test(i18n.language || '')
    const perpetualLabel = t('commonall_filter_dropdown_perpetual')
    return (
        <View style={styles.card}>
            <AppText
                className="text-[--color-text]"
                style={styles.titleText}
                fontFamily="medium"
                useFontForAllLanguages
            >
                USDT
            </AppText>
            <View style={styles.cardGap}>
                <OrderInfoRow
                    label={t('trade_chart_function_filter_options_futures')}
                    value={
                        formatFundingRateSymbol(item?.symbol) +
                        (isEnglish ? ' ' : '') +
                        perpetualLabel
                    }
                />
                <OrderInfoRow
                    label={t('stonks_total_amount')}
                    value={amount > 0 ? `+${item?.fundAmt}` : (item?.fundAmt ?? '--')}
                    valueClassName={
                        amount > 0 ? 'text-[--color-text-up]' : 'text-[--color-text-down]'
                    }
                />
                <OrderInfoRow
                    label={t('swaptrade_home_txs_time')}
                    value={formatContractTime(item?.settleTime)}
                />
            </View>
        </View>
    )
})

const ContractFundingRateTab = () => {
    const { t } = useTranslation()

    const fetchRecordsPage = useCallback(async ({ page, pageSize }) => {
        const res = await getUserFundingRateRecords({ PageIndex: page, PageSize: pageSize })
        if (res?.extra?.code !== 0) return []
        return Array.isArray(res?.data?.list) ? res.data.list : []
    }, [])

    const {
        data: records,
        refreshing,
        loadingMore,
        onRefresh,
        onEndReached,
    } = useContractHistoryPagination(fetchRecordsPage)

    useEffect(() => {
        onRefresh()
    }, [onRefresh])

    const renderItem = useCallback(({ item }) => <FundingRateCard item={item} />, [])
    const keyExtractor = useCallback((item, index) => `${item?.settleTime ?? index}`, [])

    return (
        <ContractHistoryList
            data={records}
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
    titleText: {
        fontSize: scaleUpFont(16),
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

export default ContractFundingRateTab
