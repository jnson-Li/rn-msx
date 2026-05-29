import React, { useEffect, useRef } from 'react'
import { View, ScrollView, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import translations from './multi-language'
import BottomCard from '@/components/BottomCard'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import AppText from '@/components/AppText'
import { jsTheme } from '@/theme/jstheme'

type DailyProfitSheetProps = {
    isOpen: boolean
    onClose: () => void
    startAsset?: string
    startTime?: string
    endAsset?: string
    endTime?: string
    netInflowAsset?: string
    depositAmount?: string
    withdrawAmount?: string
    otherAmount?: string
    todayProfit?: string
}

type RowItemProps = {
    label: string
    value: string
    valueClassName?: string
    valueStyle?: object
    className?: string
}

type BottomCardRef = {
    open: () => void
    close: () => void
}

const TypedBottomCard = BottomCard as React.ComponentType<
    React.PropsWithChildren<{
        ref?: React.Ref<BottomCardRef>
        snapPoints?: string[]
        handleDismiss?: () => void
        handleChanges?: (opened: boolean) => void
        enableContentPanningGesture?: boolean
    }>
>

const styles = StyleSheet.create({
    scrollContent: {
        paddingBottom: proportionalVerticalScale(36),
    },
    title: {
        marginBottom: proportionalVerticalScale(40),
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(24),
    },
    section: {
        paddingBottom: proportionalVerticalScale(20),
    },
    assetSectionContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    assetTextGroup: {
        flex: 1,
        paddingRight: proportionalScale(12),
    },
    assetLabel: {
        marginBottom: proportionalVerticalScale(8),
    },
    row: {
        marginBottom: proportionalVerticalScale(20),
    },
    primaryText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(20),
    },
    secondaryText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(20),
    },
    timeText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(20),
    },
    subRowSpacing: {
        marginBottom: proportionalVerticalScale(12),
    },
    sectionDivider: {
        height: 1,
        marginBottom: proportionalVerticalScale(20),
    },
    profitRow: {
        marginBottom: proportionalVerticalScale(20),
    },
    formulaText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(22),
    },
    formulaSpacing: {
        marginBottom: proportionalVerticalScale(12),
    },
    disclaimerDivider: {
        height: 1,
        marginBottom: proportionalVerticalScale(24),
    },
    disclaimerText: {
        paddingRight: proportionalScale(4),
        fontSize: proportionalFontScale(10),
        lineHeight: proportionalVerticalScale(16),
    },
})

const RowItem = ({
    label,
    value,
    valueClassName = '',
    valueStyle,
    className = '',
}: RowItemProps) => {
    const resolvedValueClassName = valueClassName || 'text-[--color-text]'

    return (
        <View className={`flex-row items-center justify-between ${className}`} style={styles.row}>
            <AppText className="font-medium text-[--color-text]" style={styles.primaryText}>
                {label}
            </AppText>
            <AppText
                className={`font-medium ${resolvedValueClassName}`}
                style={[styles.primaryText, valueStyle]}
                useFontForAllLanguages
                fontFamily="medium"
            >
                {value}
            </AppText>
        </View>
    )
}

const SubRowItem = ({
    label,
    value,
    valueClassName = '',
    valueStyle,
    className = '',
}: RowItemProps) => {
    const resolvedValueClassName = valueClassName || 'text-[--color-text]'

    return (
        <View
            className={`flex-row items-center justify-between ${className}`}
            style={styles.subRowSpacing}
        >
            <AppText className="text-[--color-text-weak]" style={styles.secondaryText}>
                {label}
            </AppText>
            <AppText
                className={resolvedValueClassName}
                style={[styles.secondaryText, valueStyle]}
                useFontForAllLanguages
                fontFamily="medium"
            >
                {value}
            </AppText>
        </View>
    )
}

const getSignedNumberFromText = (value: string) => {
    const normalizedValue = value.replace(/,/g, '').replace(/[^\d.-]/g, '')
    const numericValue = Number(normalizedValue)

    return Number.isFinite(numericValue) ? numericValue : 0
}

const getProfitValueColor = (value: string, priceColorConfig: any, theme: string) => {
    const numericValue = getSignedNumberFromText(value)

    if (numericValue < 0) return priceColorConfig?.downColor || '#FF5000'
    if (numericValue > 0) return priceColorConfig?.upColor || '#00C805'

    return jsTheme[theme]?.colorText || jsTheme.dark.colorText
}

export default function DailyProfitSheet({
    isOpen,
    onClose,
    startAsset = '--',
    startTime = '--',
    endAsset = '--',
    endTime = '--',
    netInflowAsset = '--',
    depositAmount = '--',
    withdrawAmount = '--',
    otherAmount = '--',
    todayProfit = '--',
}: DailyProfitSheetProps) {
    const { i18n } = useTranslation()
    const { theme, priceColorConfig } = useSelector((state: any) => state.user)
    const currentLang = i18n.language || 'en'
    const t_local = translations[currentLang] || translations.en
    const bottomCardRef = useRef<BottomCardRef>(null)
    const todayProfitColor = getProfitValueColor(todayProfit, priceColorConfig, theme)
    const withdrawAmountColor = getProfitValueColor(withdrawAmount, priceColorConfig, theme)

    useEffect(() => {
        if (isOpen) {
            bottomCardRef.current?.open()
            return
        }

        bottomCardRef.current?.close()
    }, [isOpen])
    console.log('[ DailyProfitSheet ] >', {
        startAsset,
        startTime,
        endAsset,
        endTime,
        netInflowAsset,
        depositAmount,
        withdrawAmount,
        otherAmount,
        todayProfit,
    })
    return (
        <TypedBottomCard
            ref={bottomCardRef}
            snapPoints={['74%']}
            handleDismiss={onClose}
            handleChanges={(opened) => {
                if (!opened) {
                    onClose()
                }
            }}
            enableContentPanningGesture={false}
        >
            <View className="flex-1 px-0">
                <ScrollView
                    style={{ flex: 1, width: '100%' }}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    <AppText
                        className="text-center font-medium text-[--color-text]"
                        style={styles.title}
                        fontFamily="medium"
                    >
                        {t_local.stonks_today_profit_title}
                    </AppText>

                    {/* 期初资产 */}
                    <View style={styles.section}>
                        <View style={styles.assetSectionContent}>
                            <View style={styles.assetTextGroup}>
                                <AppText
                                    className="font-medium text-[--color-text]"
                                    style={[styles.primaryText, styles.assetLabel]}
                                >
                                    {t_local.stonks_beginning_asset}
                                </AppText>
                                <AppText
                                    className="text-[--color-text-subtle]"
                                    style={styles.timeText}
                                    useFontForAllLanguages
                                >
                                    {startTime}
                                </AppText>
                            </View>
                            <AppText
                                className="font-medium text-[--color-text]"
                                style={styles.primaryText}
                                useFontForAllLanguages
                                fontFamily="medium"
                            >
                                {startAsset}
                            </AppText>
                        </View>
                    </View>

                    {/* 期末资产 */}
                    <View style={styles.section}>
                        <View style={styles.assetSectionContent}>
                            <View style={styles.assetTextGroup}>
                                <AppText
                                    className="font-medium text-[--color-text]"
                                    style={[styles.primaryText, styles.assetLabel]}
                                >
                                    {t_local.stonks_ending_asset}
                                </AppText>
                                <AppText
                                    className="text-[--color-text-subtle]"
                                    style={styles.timeText}
                                    useFontForAllLanguages
                                >
                                    {endTime}
                                </AppText>
                            </View>
                            <AppText
                                className="font-medium text-[--color-text]"
                                style={styles.primaryText}
                                useFontForAllLanguages
                                fontFamily="medium"
                            >
                                {endAsset}
                            </AppText>
                        </View>
                    </View>

                    <View className="bg-[--color-border-line]" style={styles.sectionDivider} />

                    {/* 净流入资产 */}
                    <View style={styles.section}>
                        <RowItem
                            label={t_local.stonks_net_inflow_asset}
                            value={netInflowAsset}
                            className="mb-2"
                        />

                        <SubRowItem
                            label={t_local.stonks_deposit}
                            value={depositAmount}
                            className=""
                        />

                        <SubRowItem
                            label={t_local.stonks_withdraw}
                            value={withdrawAmount}
                            valueStyle={{ color: withdrawAmountColor }}
                            className=""
                        />

                        <SubRowItem label={t_local.stonks_other} value={otherAmount} />
                    </View>

                    <View className="bg-[--color-border-line]" style={styles.sectionDivider} />

                    {/* 今日收益 */}
                    <View style={styles.section}>
                        <RowItem
                            label={t_local.stonks_today_profit_title}
                            value={todayProfit}
                            valueStyle={{ color: todayProfitColor }}
                        />

                        <AppText
                            className="text-[--color-text-subtle]"
                            style={[styles.formulaText, styles.formulaSpacing]}
                        >
                            {t_local.stonks_today_profit_formula_1}
                        </AppText>
                        <AppText className="text-[--color-text-subtle]" style={styles.formulaText}>
                            {t_local.stonks_today_profit_formula_2}
                        </AppText>
                    </View>

                    <View className="bg-[--color-border-line]" style={styles.sectionDivider} />

                    <AppText
                        className="text-[--color-text-subtle] opacity-80"
                        style={styles.disclaimerText}
                    >
                        {t_local.stonks_today_profit_disclaimer}
                    </AppText>
                </ScrollView>
            </View>
        </TypedBottomCard>
    )
}
