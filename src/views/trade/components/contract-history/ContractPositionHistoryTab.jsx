import React, { useCallback, useEffect, useRef } from 'react'
import { View, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import { getStockContractHistoryPositions } from '@/api/contract'
import ContractHistoryList from './ContractHistoryList'
import useContractHistoryPagination from '../../hooks/useContractHistoryPagination'
import { ContractInfoHeader } from '@/features/trade/contract/components/ContractInfoHeader'
import ContractRealizedPnlPopup from '@/features/trade/contract/components/ContractRealizedPnlPopup'
import { formatContractQtyUnit, formatContractTime } from '../../utils/contractHistoryUtils'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'
import { truncateDecimalTrimZero } from '@/utils/utils'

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
    return num > 0
        ? `+${truncateDecimalTrimZero(value, 2, true)}`
        : String(truncateDecimalTrimZero(value, 2, true))
}

function TwoColRow({
    leftLabel,
    leftValue,
    rightLabel,
    rightValue,
    highlight = false,
    leftValueClass,
    rightValueClass,
    onLeftLabelPress,
}) {
    const defaultClass = highlight ? 'text-[--color-text-up]' : 'text-[--color-text]'
    const leftClass = leftValueClass || defaultClass
    const rightClass = rightValueClass || defaultClass
    return (
        <>
            <View style={styles.metaRow}>
                <AppText
                    className="text-[--color-text-subtle]"
                    style={styles.metaText}
                    onPress={onLeftLabelPress}
                >
                    {leftLabel}
                </AppText>
                <AppText className="text-[--color-text-subtle]" style={styles.metaText}>
                    {rightLabel}
                </AppText>
            </View>
            <View style={styles.valueRow}>
                <AppText
                    className={leftClass}
                    style={highlight ? styles.valueStrong : styles.valueText}
                    fontFamily="medium"
                    useFontForAllLanguages
                >
                    {leftValue}
                </AppText>
                <AppText
                    className={rightClass}
                    style={[highlight ? styles.valueStrong : styles.valueText, styles.valueRight]}
                    fontFamily="medium"
                    useFontForAllLanguages
                >
                    {rightValue}
                </AppText>
            </View>
        </>
    )
}

const PositionHistoryCard = React.memo(({ item, onOpenRealizedPnl }) => {
    const { t } = useTranslation()
    const unit = formatContractQtyUnit(item)

    return (
        <View style={styles.card}>
            <ContractInfoHeader
                position={item}
                style={styles.cardHeader}
                rightContent={
                    <AppText
                        className="text-[--color-text-subtle]"
                        style={styles.statusText}
                        fontFamily="medium"
                    >
                        {item.posStatus === 5
                            ? t('stonks_has_liquidated_position')
                            : t('stonks_position_fully_closed')}
                    </AppText>
                }
            />
            <View style={styles.cardGap}>
                <View>
                    <TwoColRow
                        leftLabel={t('stonks_close_position_pnl')}
                        leftValue={formatPnl(item?.realPnl)}
                        leftValueClass={getPnlColorClass(item?.realPnl)}
                        onLeftLabelPress={() => onOpenRealizedPnl?.(item)}
                        rightLabel={`${t('stonks_closed_volume')}`}
                        rightValue={item?.sellVolTotal + ' ' + unit ?? '--'}
                        rightValueClass="text-[--color-text]"
                    />
                </View>
                <View>
                    <TwoColRow
                        leftLabel={`${t('stonks_opening_prices')} / ${t('stonks_closing_price')}`}
                        leftValue={`${item?.avgPrice ?? '--'} / ${item?.closePrice ?? '--'}`}
                        rightLabel={t('stonks_maximum_position_size')}
                        rightValue={item?.buyVolTotal ?? '--'}
                    />
                </View>
                <View>
                    <TwoColRow
                        leftLabel={t('stonks_opening_time')}
                        leftValue={formatContractTime(item?.ctime)}
                        leftValueClass="text-[--color-text-subtle]"
                        rightLabel={t('stonks_closing_time')}
                        rightValue={formatContractTime(item?.closeTime)}
                        rightValueClass="text-[--color-text-subtle]"
                    />
                </View>
            </View>
        </View>
    )
})

const ContractPositionHistoryTab = () => {
    const { t } = useTranslation()
    const realizedPnlPopupRef = useRef(null)

    const handleOpenRealizedPnl = useCallback((item) => {
        const detail = item?.realizedPnlDetail
        realizedPnlPopupRef.current?.open({
            realizedPnl: detail?.total,
            closeProfit: detail?.closePnl,
            fundingRate: detail?.fundingFee,
            fee: detail?.fee,
            // 未发生过部分平仓时隐藏“平仓收益”行
            hasPartialClose: !!detail?.hasPartialClose,
            unit: 'USDT',
        })
    }, [])

    const fetchPositionsPage = useCallback(async ({ page, pageSize }) => {
        const res = await getStockContractHistoryPositions({ PageIndex: page, PageSize: pageSize })
        if (res?.extra?.code !== 0) return []
        return Array.isArray(res?.data?.list) ? res.data.list : []
    }, [])

    const {
        data: positions,
        refreshing,
        loadingMore,
        onRefresh,
        onEndReached,
    } = useContractHistoryPagination(fetchPositionsPage)

    useEffect(() => {
        onRefresh()
    }, [onRefresh])

    const renderItem = useCallback(
        ({ item }) => (
            <PositionHistoryCard item={item} onOpenRealizedPnl={handleOpenRealizedPnl} />
        ),
        [handleOpenRealizedPnl],
    )
    const keyExtractor = useCallback(
        (item, index) => `${item?.id ?? index}-${item?.ctime ?? index}`,
        [],
    )

    return (
        <>
            <ContractHistoryList
                data={positions}
                loading={refreshing}
                loadingMore={loadingMore}
                onRefresh={onRefresh}
                onEndReached={onEndReached}
                emptyText={t('common_no_related_data')}
                keyExtractor={keyExtractor}
                renderItem={renderItem}
            />
            <ContractRealizedPnlPopup ref={realizedPnlPopupRef} />
        </>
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
    statusText: {
        fontSize: scaleUpFont(12),
    },
    cardGap: {
        gap: scaleUp(10),
    },
    metaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    valueRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingTop: scaleUp(2),
    },
    metaText: {
        fontSize: scaleUpFont(12),
    },
    valueText: {
        fontSize: scaleUpFont(14),
    },
    valueStrong: {
        fontSize: scaleUpFont(16),
    },
    valueRight: {
        textAlign: 'right',
    },
})

export default ContractPositionHistoryTab
