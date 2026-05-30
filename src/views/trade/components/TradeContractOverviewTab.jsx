import React, { memo, useMemo } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import TradeInfoRow from '@/features/trade/shared/components/TradeInfoRow'
import navigation from '@/navigation/navigation'
import { formatNumber, formatNumberWithCommasFixed2, truncateDecimals } from '@/utils/utils'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const ps = (value) => proportionalScale(value)
const pv = (value) => proportionalVerticalScale(value)
const pf = (value) => proportionalFontScale(value)

const hasValue = (value) => value !== undefined && value !== null && value !== ''

const pickFirstValue = (source, keys = []) => {
    for (const key of keys) {
        if (hasValue(source?.[key])) return source[key]
    }
    return undefined
}

const formatPrice = (value, precision = 2) => {
    if (!hasValue(value)) return '--'
    return `$${formatNumberWithCommasFixed2(value, '--', precision)}`
}

const formatPercent = (value) => {
    if (!hasValue(value)) return '--'
    const numberValue = Number(value)
    if (!Number.isFinite(numberValue)) return '--'
    return `${numberValue > 0 ? '+' : ''}${truncateDecimals(numberValue, 2)}%`
}

const formatPlain = (value) => {
    if (!hasValue(value)) return '--'
    return `${value}`
}

const formatVolume = (value) => {
    if (!hasValue(value)) return '--'
    return formatNumber(value)
}

function TradeContractOverviewTab({ symbol, activeMode, contractDetail, extInfo, market }) {
    const { t } = useTranslation()
    const precision = Number(contractDetail?.pricePrecision ?? 2)
    const ext = extInfo || {}

    // Contract detail fields are not fully aligned across products, so normalize here once.
    const summaryRows = useMemo(
        () => [
            {
                label: t('stonks_opening_price'),
                value: formatPrice(
                    pickFirstValue(contractDetail, ['open', 'openPrice', 'open_price']) ??
                        pickFirstValue(ext, ['open_price', 'open']),
                    precision,
                ),
            },
            {
                label: t('stonks_previous_closing_price'),
                value: formatPrice(
                    pickFirstValue(contractDetail, ['preclose', 'preClose', 'closePrice']) ??
                        pickFirstValue(ext, ['prev_close_price', 'preclose']),
                    precision,
                ),
            },
            {
                label: t('stonks_24h_high'),
                value: formatPrice(
                    pickFirstValue(contractDetail, ['high24', 'high', 'maxPrice']) ??
                        pickFirstValue(ext, ['high_price', 'high']),
                    precision,
                ),
            },
            {
                label: t('stonks_24h_low'),
                value: formatPrice(
                    pickFirstValue(contractDetail, ['low24', 'low', 'minPrice']) ??
                        pickFirstValue(ext, ['low_price', 'low']),
                    precision,
                ),
            },
            {
                label: t('commonall_filter_title_volume'),
                value: formatVolume(
                    pickFirstValue(contractDetail, ['volume24', 'volume', 'amount', 'vol']) ??
                        pickFirstValue(ext, ['volume']),
                ),
            },
            {
                label: t('kline_label_change_rate'),
                value: formatPercent(
                    market?.changePercent ?? contractDetail?.upDownsScope ?? contractDetail?.change,
                ),
            },
            {
                label: t('stonks_mark_price'),
                value: formatPrice(market?.latestPrice ?? contractDetail?.price, precision),
            },
            {
                label: t('stonks_current_leverage'),
                value: formatPlain(
                    hasValue(contractDetail?.leverage)
                        ? `${contractDetail.leverage}X`
                        : contractDetail?.leverTypes?.join?.(' / '),
                ),
            },
        ],
        [contractDetail, ext, market?.changePercent, market?.latestPrice, precision, t],
    )

    return (
        <View style={styles.wrapper}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={styles.section}>
                    <AppText
                        className="text-[--color-text] font-[600]"
                        style={styles.sectionTitle}
                        fontFamily="semibold"
                    >
                        {t('stonks_chart_tab_overview')}
                    </AppText>
                    <View style={styles.card}>
                        {summaryRows.map((row, index) => (
                            <TradeInfoRow
                                key={row.label}
                                label={row.label}
                                value={row.value}
                                style={index < summaryRows.length - 1 ? styles.row : null}
                            />
                        ))}
                    </View>
                </View>
            </ScrollView>

            <AppButton
                style={styles.tradeButton}
                textStyle={styles.tradeButtonText}
                textClassName=""
                onPress={() => {
                    if (!symbol) return
                    navigation.navigateToBottomTab('ContractPage', {
                        mode: activeMode,
                        symbol,
                    })
                }}
                type="darkdeal"
            >
                {t('commonall_enterfield_btn_trade')}
            </AppButton>
        </View>
    )
}

const styles = StyleSheet.create({
    wrapper: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: ps(16),
        paddingBottom: pv(16),
    },
    section: {
        paddingTop: pv(8),
        gap: pv(12),
    },
    sectionTitle: {
        fontSize: pf(16),
        lineHeight: pf(22),
    },
    card: {
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.12)',
        borderRadius: ps(12),
        paddingHorizontal: ps(12),
        paddingVertical: pv(4),
        gap: pv(12),
    },
    row: {
        paddingBottom: pv(12),
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.08)',
    },
    tradeButton: {
        height: pv(44),
        marginHorizontal: pv(16),
        marginVertical: pv(16),
        borderRadius: pv(22),
    },
    tradeButtonText: {
        fontSize: pf(16),
        fontWeight: '500',
    },
})

export default memo(TradeContractOverviewTab)
