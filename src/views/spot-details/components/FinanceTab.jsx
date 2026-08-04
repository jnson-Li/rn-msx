import { View, ScrollView, StyleSheet } from 'react-native'
import { memo, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { HStack, VStack } from '@/components/ui'
import SkeletonLoading from 'expo-skeleton-loading'
import AppText from '@/components/AppText'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { useSelector } from 'react-redux'
import {
    fmtLocaleMoney,
    fmtNum,
    fmtPercent,
    fmtPercentRaw,
    pickFirstItem,
} from './financeFormatters'

const ps = (n) => proportionalScale(n)
const pv = (n) => proportionalVerticalScale(n)
const pf = (n) => proportionalFontScale(n)

const isZhLang = (lang) => lang === 'zh' || lang === 'zh_TW'

// 报告期标签：按设计统一展示为年报
// - 中文（zh / zh_TW）：完整日期 + 年报（如 "2025-12-27年报"）
// - 其他语言：仅年份 + 年报标签（如 "2025 Annual Report"）
const formatPeriodLabel = (item, t, lang) => {
    if (!item || !item.period_end) return ''
    // 去除年报 不判断语言  所有语言展示日期格式一样
    // const annualLabel = t('stonks_detail_period_annual')
    const annualLabel = ''
    return `${item.period_end}${annualLabel}`
    // if (isZhLang(lang)) {
    //     return `${item.period_end}${annualLabel}`
    // }
    // const year = String(item.period_end).slice(0, 4)
    // if (!/^\d{4}$/.test(year)) return ''
    // return `${year} ${annualLabel}`
}

const ModuleDivider = () => (
    <View className="bg-[--color-border-line]" style={styles.moduleDivider} />
)

const FinanceTab = memo(({ extInfo, loading = false }) => {
    const { t, i18n } = useTranslation()
    const { theme } = useSelector((state) => state.user)

    const skeletonBackground = theme === 'light' ? '#FFFFFF' : '#000000'
    const skeletonHighlight = theme === 'light' ? '#EAEAEA' : '#191919'

    const incomeItem = useMemo(() => pickFirstItem(extInfo?.income_statements) || {}, [extInfo])
    const balanceItem = useMemo(() => pickFirstItem(extInfo?.balance_sheets) || {}, [extInfo])
    const cashFlowItem = useMemo(
        () => pickFirstItem(extInfo?.cash_flow_statements) || {},
        [extInfo],
    )

    const isLoaded = !loading && extInfo !== null && extInfo !== undefined

    const fmtMoney = (v) => fmtLocaleMoney(v, i18n.language)
    const fmtPerShare = (v) => fmtLocaleMoney(v, i18n.language, { perShare: true })

    const renderSkeleton = (width = ps(80)) => (
        <SkeletonLoading background={skeletonBackground} highlight={skeletonHighlight}>
            <View
                className="bg-[--color-background-primary100]"
                style={{ width, height: pv(16), borderRadius: ps(4) }}
            />
        </SkeletonLoading>
    )

    const renderRowValue = (value, formatter) => {
        if (!isLoaded) return renderSkeleton(ps(80))
        if (value === undefined || value === null || value === '') {
            return (
                <AppText
                    className="text-[--color-text]"
                    style={styles.rowValue}
                    fontFamily="medium"
                    useFontForAllLanguages
                >
                    --
                </AppText>
            )
        }
        const formatted = formatter ? formatter(value) : value
        if (formatted === null || formatted === undefined) {
            return (
                <AppText
                    className="text-[--color-text]"
                    style={styles.rowValue}
                    fontFamily="medium"
                    useFontForAllLanguages
                >
                    --
                </AppText>
            )
        }
        return (
            <AppText
                className="text-[--color-text] font-[500]"
                style={styles.rowValue}
                fontFamily="medium"
                useFontForAllLanguages
            >
                {formatted}
            </AppText>
        )
    }

    const renderFinanceRow = (label, value, formatter) => (
        <HStack className="justify-between items-center" style={styles.row}>
            <AppText
                className="text-[--color-text-subtle]"
                style={styles.rowLabel}
                fontFamily="regular"
            >
                {label}
            </AppText>
            {renderRowValue(value, formatter)}
        </HStack>
    )

    const renderSection = (title, item, rows) => {
        const periodLabel = formatPeriodLabel(item, t, i18n.language)
        return (
            <VStack style={styles.section}>
                <HStack style={styles.sectionHeader}>
                    <AppText
                        className="text-[--color-text] font-[600]"
                        style={styles.sectionTitle}
                        fontFamily="semibold"
                    >
                        {title}
                    </AppText>
                    {!!periodLabel && (
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={styles.periodLabel}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {periodLabel}
                        </AppText>
                    )}
                </HStack>
                <VStack style={styles.rowList}>
                    {rows.map((row, idx) => (
                        <View key={idx}>
                            {renderFinanceRow(row.label, row.value, row.formatter)}
                        </View>
                    ))}
                </VStack>
            </VStack>
        )
    }

    return (
        <View style={styles.wrapper}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {/* 利润表 */}
                {renderSection(t('stonks_detail_finance_income_statement'), incomeItem, [
                    {
                        label: t('stonks_detail_revenue'),
                        value: incomeItem.revenue,
                        formatter: fmtMoney,
                    },
                    // {
                    //     label: t('stonks_detail_revenue_non_gaap'),
                    //     value: null,
                    //     formatter: () => null,
                    // },
                    {
                        label: t('stonks_detail_revenue_yoy_growth'),
                        value: incomeItem.revenue_yoy_growth,
                        formatter: fmtPercentRaw,
                    },
                    {
                        label: t('stonks_detail_gross_profit'),
                        value: incomeItem.gross_profit,
                        formatter: fmtMoney,
                    },
                    {
                        label: t('stonks_detail_net_income'),
                        value: incomeItem.net_income_attributable_common,
                        formatter: fmtMoney,
                    },
                    // {
                    //     label: t('stonks_detail_net_income_non_gaap'),
                    //     value: null,
                    //     formatter: () => null,
                    // },
                    {
                        label: t('stonks_detail_revenue_per_share'),
                        value: incomeItem.revenue_per_share,
                        formatter: fmtPerShare,
                    },
                    {
                        label: t('stonks_detail_ebitda'),
                        value: incomeItem.ebitda,
                        formatter: fmtMoney,
                    },
                ])}

                <ModuleDivider />

                {/* 资产负债表 */}
                {renderSection(t('stonks_detail_finance_balance_sheet'), balanceItem, [
                    {
                        label: t('stonks_detail_total_liabilities'),
                        value: balanceItem.total_liabilities,
                        formatter: fmtMoney,
                    },
                    {
                        label: t('stonks_detail_liability_to_asset_ratio'),
                        value: balanceItem.liability_to_asset_ratio,
                        formatter: fmtPercent,
                    },
                    {
                        label: t('stonks_detail_current_ratio'),
                        value: balanceItem.current_ratio,
                        formatter: fmtNum(2),
                    },
                    {
                        label: t('stonks_detail_cash_and_equivalents'),
                        value: balanceItem.cash_and_equivalents,
                        formatter: fmtMoney,
                    },
                    {
                        label: t('stonks_detail_book_value_per_share'),
                        value: balanceItem.book_value_per_share,
                        formatter: fmtPerShare,
                    },
                    // {
                    //     label: t('stonks_detail_roe'),
                    //     value: balanceItem.return_on_equity,
                    //     formatter: fmtPercent,
                    // },
                    // {
                    //     label: t('stonks_detail_roa'),
                    //     value: balanceItem.return_on_assets,
                    //     formatter: fmtPercent,
                    // },
                    // {
                    //     label: t('stonks_detail_ebitda'),
                    //     value: balanceItem.ebitda,
                    //     formatter: fmtMoney,
                    // },
                    {
                        label: t('stonks_detail_long_term_debt'),
                        value: balanceItem.long_term_debt,
                        formatter: fmtMoney,
                    },
                    {
                        label: t('stonks_detail_total_equity'),
                        value: balanceItem.total_equity,
                        formatter: fmtMoney,
                    },
                ])}

                <ModuleDivider />

                {/* 现金流量表 */}
                {renderSection(t('stonks_detail_finance_cash_flow'), cashFlowItem, [
                    {
                        label: t('stonks_detail_operating_cash_flow'),
                        value: cashFlowItem.operating_cash_flow,
                        formatter: fmtMoney,
                    },
                    {
                        label: t('stonks_detail_financing_cash_flow'),
                        value: cashFlowItem.financing_cash_flow,
                        formatter: fmtMoney,
                    },
                    {
                        label: t('stonks_detail_free_cash_flow'),
                        value: cashFlowItem.free_cash_flow,
                        formatter: fmtMoney,
                    },
                    {
                        label: t('stonks_detail_investing_cash_flow'),
                        value: cashFlowItem.investing_cash_flow,
                        formatter: fmtMoney,
                    },
                ])}
            </ScrollView>
        </View>
    )
})

const styles = StyleSheet.create({
    wrapper: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: ps(16),
        paddingBottom: pv(40),
    },
    section: {
        gap: pv(12),
        paddingTop: pv(8),
    },
    sectionHeader: {
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    sectionTitle: {
        fontSize: pf(16),
        lineHeight: pf(22),
    },
    periodLabel: {
        fontSize: pf(12),
        lineHeight: pf(16),
    },
    rowList: {
        gap: 0,
    },
    row: {
        paddingVertical: pv(6),
    },
    rowLabel: {
        fontSize: pf(14),
        lineHeight: pf(20),
        flexShrink: 1,
        marginRight: ps(12),
    },
    rowValue: {
        fontSize: pf(14),
        lineHeight: pf(20),
        textAlign: 'right',
    },
    moduleDivider: {
        height: StyleSheet.hairlineWidth,
        width: '100%',
        // 颜色改走 --color-border-line（深色值与原来的 rgba(255,255,255,0.12) 完全一致）
        marginVertical: pv(12),
    },
})

export default FinanceTab
