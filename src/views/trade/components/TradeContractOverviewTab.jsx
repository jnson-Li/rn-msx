import React, { memo, useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import Blurred3DBadge from '@/components/Blurred3DImage'
import { ChevronDownIcon } from '@/assets/icon'
import { HStack, VStack } from '@/components/ui'
import navigation from '@/navigation/navigation'
import { formatMarketCryptoSpotBaseSymbol } from '@/utils/marketCryptoSpotSymbol'
import { formatNumber, formatNumberWithCommasFixed2 } from '@/utils/utils'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const ps = (value) => proportionalScale(value)
const pv = (value) => proportionalVerticalScale(value)
const pf = (value) => proportionalFontScale(value)
const SCROLL_HORIZONTAL_PADDING = ps(20)

const PLACEHOLDER = '--'
const INTRO_COLLAPSED_LINES = 3

const OVERVIEW_METRIC_ROWS = [
    [
        {
            labelKey: 'trade_contract_overview_heat_rank',
            field: 'hotRank',
            flag: 'hasHotRank',
            formatter: 'rank',
        },
        {
            labelKey: 'trade_contract_overview_market_cap_rank',
            field: 'marketCapRank',
            flag: 'hasMarketCapRank',
            formatter: 'rank',
        },
    ],
    [
        {
            labelKey: 'commonall_filter_title_market_cap',
            field: 'marketCap',
            flag: 'hasMarketCap',
            formatter: 'compactMoney',
        },
        {
            labelKey: 'trade_contract_overview_circulating_supply',
            field: 'circulatingSupply',
            flag: 'hasCirculatingSupply',
            formatter: 'supply',
        },
    ],
    [
        {
            labelKey: 'trade_contract_overview_favorite_ratio',
            field: 'favoriteRatio',
            flag: 'hasFavoriteRatio',
            formatter: 'percent',
        },
        {
            labelKey: 'trade_contract_overview_circulation_rate',
            field: 'circulatingRate',
            flag: 'hasCirculatingRate',
            formatter: 'percent',
        },
    ],
    [
        {
            labelKey: 'trade_contract_overview_all_time_high',
            field: 'allTimeHigh',
            flag: 'hasAllTimeHigh',
            formatter: 'price',
        },
        {
            labelKey: 'trade_contract_overview_all_time_low',
            field: 'allTimeLow',
            flag: 'hasAllTimeLow',
            formatter: 'price',
        },
    ],
    [
        {
            labelKey: 'trade_contract_overview_issue_date',
            field: 'issueDate',
            flag: 'hasIssueDate',
            formatter: 'date',
        },
        {
            labelKey: 'trade_contract_overview_volume_market_cap',
            field: 'volumeMarketCapRatio',
            flag: 'hasVolumeMarketCapRatio',
            formatter: 'plainNumber',
        },
    ],
    [
        {
            labelKey: 'trade_contract_overview_max_supply',
            field: 'maxSupply',
            flag: 'hasMaxSupply',
            formatter: 'supply',
        },
        {
            labelKey: 'trade_contract_overview_max_supply_market_cap',
            field: 'maxSupplyMarketCap',
            flag: 'hasMaxSupplyMarketCap',
            formatter: 'compactMoney',
        },
    ],
]

const hasOverviewValue = (value) =>
    value !== undefined && value !== null && value !== '' && value !== '0'

const isZhOverviewLanguage = (language) =>
    String(language || '')
        .toLowerCase()
        .startsWith('zh')

const formatOverviewFullNumber = (value, decimals = 8) =>
    formatNumberWithCommasFixed2(value, PLACEHOLDER, decimals, true)

function formatOverviewCompactNumber(value, language) {
    const numericValue = Number(value)
    if (!Number.isFinite(numericValue)) return PLACEHOLDER

    const absValue = Math.abs(numericValue)
    const sign = numericValue < 0 ? '-' : ''

    if (isZhOverviewLanguage(language)) {
        if (absValue >= 1e12) {
            return `${sign}${formatOverviewFullNumber(absValue / 1e12, 2)}\u4e07\u4ebf`
        }
        if (absValue >= 1e8) {
            return `${sign}${formatOverviewFullNumber(absValue / 1e8, 2)}\u4ebf`
        }
        if (absValue >= 1e4) {
            return `${sign}${formatOverviewFullNumber(absValue / 1e4, 2)}\u4e07`
        }
        return `${sign}${formatOverviewFullNumber(absValue, 2)}`
    }

    return `${sign}${formatNumber(absValue, 2)}`
}

function formatOverviewRank(value) {
    const numericValue = Number(value)
    if (Number.isFinite(numericValue)) {
        return `NO.${formatOverviewFullNumber(numericValue, 0)}`
    }

    const text = String(value).trim()
    if (!text) return PLACEHOLDER
    return /^NO\./i.test(text) ? text.toUpperCase() : `NO.${text}`
}

function formatOverviewSupply(value, baseSymbol) {
    const formattedValue = formatOverviewFullNumber(value, 8)
    if (formattedValue === PLACEHOLDER) return PLACEHOLDER
    return baseSymbol ? `${formattedValue} ${baseSymbol}` : formattedValue
}

function formatOverviewPrice(value, language) {
    const numericValue = Number(value)
    if (!Number.isFinite(numericValue)) return PLACEHOLDER

    const sign = numericValue < 0 ? '-' : ''
    return `${sign}$${formatOverviewFullNumber(Math.abs(numericValue), 8)}`
}

function formatOverviewCompactMoney(value, language) {
    const numericValue = Number(value)
    if (!Number.isFinite(numericValue)) return PLACEHOLDER

    const sign = numericValue < 0 ? '-' : ''
    return `${sign}$${formatOverviewCompactNumber(Math.abs(numericValue), language)}`
}

function formatOverviewDate(value) {
    if (!value) return PLACEHOLDER

    const parsedDate = dayjs(value)
    if (parsedDate.isValid()) {
        return parsedDate.format('YYYY/MM/DD')
    }

    return String(value).replace(/-/g, '/')
}

const OVERVIEW_FORMATTERS = {
    text: (value) => String(value),
    plainNumber: (value) => formatOverviewFullNumber(value, 8),
    percent: (value) => {
        const numericValue = Number(value)
        return Number.isFinite(numericValue) ? `${formatNumber(numericValue, 2)}%` : PLACEHOLDER
    },
    rank: (value) => formatOverviewRank(value),
    supply: (value, options) => formatOverviewSupply(value, options.baseSymbol),
    price: (value, options) => formatOverviewPrice(value, options.language),
    compactMoney: (value, options) => formatOverviewCompactMoney(value, options.language),
    date: (value) => formatOverviewDate(value),
}

function resolveOverviewLanguage(descriptions, language) {
    if (!language) return 'en'
    if (descriptions?.[language]) return language

    const shortLanguage = language.split('-')[0]
    if (descriptions?.[shortLanguage]) return shortLanguage
    // if (descriptions?.zh) return 'zh'
    // if (descriptions?.en) return 'en'

    return 'en'
}

function getOverviewMetricValue({
    detail,
    rawFlags,
    field,
    flag,
    formatter = 'text',
    language,
    baseSymbol,
}) {
    if (!rawFlags?.[flag] || !hasOverviewValue(detail?.[field])) {
        return PLACEHOLDER
    }

    return OVERVIEW_FORMATTERS[formatter](detail[field], { language, baseSymbol })
}

function buildOverviewMetricRows(detail, rawFlags, t, options) {
    return OVERVIEW_METRIC_ROWS.map((row) =>
        row.map(({ labelKey, ...config }) => ({
            label: t(labelKey),
            value: getOverviewMetricValue({ detail, rawFlags, ...config, ...options }),
        })),
    )
}

function buildOverviewViewModel({ symbol, cryptoProductDetail, contractDetail, language, t }) {
    const detail = cryptoProductDetail || {}
    // profile 不通时，用详情接口数据（contractDetail / currentUS）兜底 symbol 与头像
    const fallback = contractDetail || {}
    const descriptions = detail.descriptions
    const rawFlags = detail.rawFlags
    const baseSymbol =
        detail.baseCoin ||
        fallback.baseCoin ||
        formatMarketCryptoSpotBaseSymbol(symbol || detail.symbol || fallback.symbol) ||
        symbol ||
        fallback.symbol ||
        PLACEHOLDER
    const introLanguage = resolveOverviewLanguage(descriptions, language)
    const intro = String(descriptions?.[introLanguage] || '').trim()

    return {
        baseSymbol,
        displayName: detail.baseCoin || fallback.baseCoin || '',
        zhName: detail.nameZh || detail.name_zh || fallback.nameZh || fallback.name_zh || '',
        // 头像兜底：详情接口可能只返回 icon（RWA/币币合约），无 icons 时用 icon
        iconSrc: detail.icon ?? fallback.icons ?? fallback.icon ?? null,
        // 返回数据没有介绍文案时用 --
        intro: intro || PLACEHOLDER,
        hasIntro: Boolean(intro),
        metricRows: buildOverviewMetricRows(detail, rawFlags, t, {
            language,
            baseSymbol,
        }),
    }
}

function TradeContractOverviewTab({
    symbol,
    activeMode,
    cryptoProductDetail,
    contractDetail,
    isSpotCryptoDetailLayout = false,
}) {
    const { t, i18n } = useTranslation()
    const insets = useSafeAreaInsets()
    const [introExpanded, setIntroExpanded] = useState(false)
    const [shouldShowIntroExpand, setShouldShowIntroExpand] = useState(false)

    const viewModel = useMemo(
        () =>
            buildOverviewViewModel({
                symbol,
                cryptoProductDetail,
                contractDetail,
                language: i18n.language,
                t,
            }),
        [contractDetail, cryptoProductDetail, symbol, i18n.language, t],
    )

    useEffect(() => {
        setIntroExpanded(false)
        setShouldShowIntroExpand(false)
    }, [symbol, viewModel.intro])

    const bottomActionMarginBottom = useMemo(() => Math.max(insets.bottom, pv(12)), [insets.bottom])

    const renderMetricCell = (item, alignRight = false) => (
        <VStack
            key={item.label}
            style={[styles.metricCell, alignRight ? styles.metricCellRight : null]}
        >
            <AppText
                className="text-[--color-text-subtle]"
                style={[styles.metricLabel, alignRight ? styles.alignRight : null]}
                fontFamily="regular"
            >
                {item.label}
            </AppText>
            <AppText
                className="text-[--color-text] font-[600]"
                style={[styles.metricValue, alignRight ? styles.alignRight : null]}
                fontFamily="semibold"
                useFontForAllLanguages
            >
                {item.value}
            </AppText>
        </VStack>
    )

    return (
        <View style={styles.wrapper}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <VStack style={styles.paddedSection}>
                    <HStack style={styles.assetHeader}>
                        <Blurred3DBadge
                            src={viewModel.iconSrc}
                            containerSize={ps(32)}
                            size={ps(32)}
                            symbol={viewModel.baseSymbol}
                            circular
                        />
                        <HStack style={styles.assetTitleRow}>
                            <AppText
                                className="text-[--color-text] font-[600]"
                                style={styles.assetSymbol}
                                fontFamily="semibold"
                                useFontForAllLanguages
                            >
                                {viewModel.baseSymbol}
                            </AppText>
                            {viewModel.zhName ? (
                                <AppText
                                    className="text-[--color-text-subtle]"
                                    style={styles.assetName}
                                    fontFamily="medium"
                                >
                                    {viewModel.zhName}
                                </AppText>
                            ) : null}
                        </HStack>
                    </HStack>

                    <VStack style={styles.metricList}>
                        {viewModel.metricRows.map((row, index) => (
                            <HStack key={`metric-row-${index}`} style={styles.metricRow}>
                                {renderMetricCell(row[0], false)}
                                {renderMetricCell(row[1], true)}
                            </HStack>
                        ))}
                    </VStack>
                </VStack>

                <View style={styles.divider} className="bg-[--color-border-line]" />

                <VStack style={[styles.paddedSection, styles.aboutSection]}>
                    <AppText
                        className="text-[--color-text] font-[600]"
                        style={styles.aboutTitle}
                        fontFamily="semibold"
                    >
                        {t('trade_contract_overview_about', { symbol: viewModel.baseSymbol })}
                    </AppText>
                    {viewModel.hasIntro ? (
                        <VStack style={styles.introContent}>
                            <View style={styles.introBodyWrapper}>
                                <AppText
                                    className="text-[--color-text]"
                                    style={[styles.aboutBody, styles.introMeasureText]}
                                    pointerEvents="none"
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                    onTextLayout={(event) => {
                                        const needsExpand =
                                            event.nativeEvent.lines.length > INTRO_COLLAPSED_LINES
                                        setShouldShowIntroExpand((value) =>
                                            value === needsExpand ? value : needsExpand,
                                        )
                                    }}
                                >
                                    {viewModel.intro}
                                </AppText>
                                <AppText
                                    className="text-[--color-text]"
                                    style={styles.aboutBody}
                                    numberOfLines={
                                        introExpanded
                                            ? undefined
                                            : shouldShowIntroExpand
                                              ? INTRO_COLLAPSED_LINES
                                              : undefined
                                    }
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                >
                                    {viewModel.intro}
                                </AppText>
                            </View>
                            {shouldShowIntroExpand ? (
                                <Pressable
                                    style={styles.expandButton}
                                    onPress={() => setIntroExpanded((value) => !value)}
                                >
                                    <AppText
                                        className="text-[--color-text-subtle]"
                                        style={styles.expandButtonText}
                                        fontFamily="regular"
                                    >
                                        {introExpanded
                                            ? t('stonks_detail_show_less')
                                            : t('stonks_detail_show_more')}
                                    </AppText>
                                    <View
                                        style={[
                                            styles.expandIcon,
                                            introExpanded ? styles.expandIconRotated : null,
                                        ]}
                                    >
                                        <ChevronDownIcon width={pf(9)} height={pf(6)} />
                                    </View>
                                </Pressable>
                            ) : null}
                        </VStack>
                    ) : (
                        <AppText
                            className="text-[--color-text]"
                            style={styles.aboutBody}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {viewModel.intro}
                        </AppText>
                    )}
                </VStack>
            </ScrollView>

            {!isSpotCryptoDetailLayout ? (
                <AppButton
                    style={[styles.tradeButton, { marginBottom: bottomActionMarginBottom }]}
                    textStyle={styles.tradeButtonText}
                    textClassName=""
                    onPress={() => {
                        if (!symbol) return
                        navigation.navigateToBottomTab('ContractPage', {
                            mode: activeMode,
                            symbol,
                        })
                    }}
                    // contrast 会跟随主题反色（浅色=黑底白字/深色=白底黑字）；
                    // 原来的 darkdeal 在浅色主题下是白底白字，等于按钮消失
                    type="contrast"
                >
                    {t('commonall_enterfield_btn_trade')}
                </AppButton>
            ) : (
                <View
                    className="bg-[--color-border-line]"
                    style={[
                        styles.tradeButton,
                        styles.spotDisabledBar,
                        { marginBottom: bottomActionMarginBottom },
                    ]}
                    pointerEvents="none"
                    accessibilityRole="text"
                    accessibilityState={{ disabled: true }}
                >
                    <AppText
                        className="text-[--color-text-subtle]"
                        fontFamily="medium"
                        style={styles.spotDisabledBarText}
                        useFontForAllLanguages
                    >
                        {t('spot_crypto_not_yet_listed')}
                    </AppText>
                </View>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    wrapper: {
        flex: 1,
    },
    scrollContent: {
        paddingTop: pv(16),
        paddingBottom: pv(16),
        gap: pv(20),
    },
    paddedSection: {
        paddingHorizontal: SCROLL_HORIZONTAL_PADDING,
        gap: pv(20),
    },
    assetHeader: {
        alignItems: 'center',
        gap: ps(8),
    },
    assetTitleRow: {
        flex: 1,
        alignItems: 'baseline',
        gap: ps(8),
        flexWrap: 'wrap',
    },
    assetSymbol: {
        fontSize: pf(16),
        lineHeight: 'normal',
    },
    assetName: {
        fontSize: pf(14),
        lineHeight: pf(20),
    },
    metricList: {
        gap: pv(14),
    },
    metricRow: {
        alignItems: 'flex-start',
    },
    metricCell: {
        flex: 1,
        gap: pv(4),
        alignItems: 'flex-start',
    },
    metricCellRight: {
        alignItems: 'flex-end',
    },
    metricLabel: {
        fontSize: pf(13),
        lineHeight: pf(18),
    },
    metricValue: {
        fontSize: pf(16),
        lineHeight: pf(22),
    },
    alignRight: {
        textAlign: 'right',
    },
    aboutSection: {
        gap: pv(12),
    },
    introContent: {
        gap: pv(4),
    },
    aboutTitle: {
        fontSize: pf(16),
        lineHeight: pf(22),
    },
    introBodyWrapper: {
        position: 'relative',
    },
    aboutBody: {
        fontSize: pf(14),
        lineHeight: pf(22),
    },
    introMeasureText: {
        position: 'absolute',
        opacity: 0,
        left: 0,
        right: 0,
        zIndex: -1,
    },
    expandButton: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: ps(4),
    },
    expandButtonText: {
        fontSize: pf(14),
        lineHeight: pf(20),
    },
    expandIcon: {
        marginTop: pv(2),
    },
    expandIconRotated: {
        transform: [{ rotate: '180deg' }],
    },
    tradeButton: {
        height: pv(44),
        marginHorizontal: ps(16),
        marginTop: pv(16),
        borderRadius: pv(22),
    },
    tradeButtonText: {
        fontSize: pf(16),
        fontWeight: '500',
    },
    spotDisabledBar: {
        // 底色改走 --color-border-line（深色值与原来的 rgba(255,255,255,0.12) 完全一致）
        alignItems: 'center',
        justifyContent: 'center',
    },
    spotDisabledBarText: {
        // 文字色改走 --color-text-subtle（深色值与原来的 rgba(255,255,255,0.5) 完全一致）
        fontSize: pf(16),
    },
    divider: {
        height: StyleSheet.hairlineWidth,
        alignSelf: 'stretch',
    },
})

export default memo(TradeContractOverviewTab)
