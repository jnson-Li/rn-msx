import React, { memo, useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import Blurred3DBadge from '@/components/Blurred3DImage'
import { ChevronDownIcon } from '@/assets/icon'
import { HStack, VStack } from '@/components/ui'
import navigation from '@/navigation/navigation'
import { formatMarketCryptoSpotBaseSymbol } from '@/utils/marketCryptoSpotSymbol'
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

// 对接接口后，在此把数据源映射为页面展示结构即可。
function buildOverviewViewModel({ symbol, contractDetail, t }) {
    const baseSymbol =
        formatMarketCryptoSpotBaseSymbol(symbol || contractDetail?.symbol) || PLACEHOLDER

    return {
        baseSymbol,
        displayName: '比特币', // 如：比特币
        iconSrc: contractDetail?.icon ?? null,
        intro: '33333333333333', // 简介文案
        metricRows: [
            [
                { label: t('trade_contract_overview_heat_rank'), value: PLACEHOLDER },
                { label: t('trade_contract_overview_market_cap_rank'), value: PLACEHOLDER },
            ],
            [
                { label: t('commonall_filter_title_market_cap'), value: PLACEHOLDER },
                { label: t('trade_contract_overview_circulating_supply'), value: PLACEHOLDER },
            ],
            [
                { label: t('trade_contract_overview_favorite_ratio'), value: PLACEHOLDER },
                { label: t('trade_contract_overview_circulation_rate'), value: PLACEHOLDER },
            ],
            [
                { label: t('trade_contract_overview_all_time_high'), value: PLACEHOLDER },
                { label: t('trade_contract_overview_all_time_low'), value: PLACEHOLDER },
            ],
            [
                { label: t('trade_contract_overview_issue_date'), value: PLACEHOLDER },
                { label: t('trade_contract_overview_volume_market_cap'), value: PLACEHOLDER },
            ],
            [
                { label: t('trade_contract_overview_max_supply'), value: PLACEHOLDER },
                { label: t('trade_contract_overview_max_supply_market_cap'), value: PLACEHOLDER },
            ],
        ],
    }
}

function TradeContractOverviewTab({ symbol, activeMode, contractDetail }) {
    const { t } = useTranslation()
    const insets = useSafeAreaInsets()
    const [introExpanded, setIntroExpanded] = useState(false)

    const viewModel = useMemo(
        () => buildOverviewViewModel({ symbol, contractDetail, t }),
        [contractDetail, symbol, t],
    )

    useEffect(() => {
        setIntroExpanded(false)
    }, [symbol])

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
                            forceDark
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
                            {viewModel.displayName ? (
                                <AppText
                                    className="text-[--color-text-subtle]"
                                    style={styles.assetName}
                                    fontFamily="medium"
                                >
                                    {viewModel.displayName}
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

                {viewModel.intro ? (
                    <VStack style={[styles.paddedSection, styles.aboutSection]}>
                        <AppText
                            className="text-[--color-text] font-[600]"
                            style={styles.aboutTitle}
                            fontFamily="semibold"
                        >
                            {t('trade_contract_overview_about', { symbol: viewModel.baseSymbol })}
                        </AppText>
                        <AppText
                            className="text-[--color-text]"
                            style={styles.aboutBody}
                            numberOfLines={introExpanded ? undefined : 4}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {viewModel.intro}
                        </AppText>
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
                    </VStack>
                ) : null}
            </ScrollView>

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
    aboutTitle: {
        fontSize: pf(16),
        lineHeight: pf(22),
    },
    aboutBody: {
        fontSize: pf(14),
        lineHeight: pf(22),
    },
    expandButton: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: ps(4),
        marginTop: pv(4),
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
    divider: {
        height: StyleSheet.hairlineWidth,
        alignSelf: 'stretch',
    },
})

export default memo(TradeContractOverviewTab)
