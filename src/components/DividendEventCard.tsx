import React, { useMemo, useCallback } from 'react'
import { View, Pressable, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import Blurred3DBadge from '@/components/Blurred3DImage'
import { truncateDecimalTrimZero, formatNumberWithCommasFixed2 } from '@/utils/utils'
import { proportStyles } from '@/styles/proportStyles'

export type DividendStockItem = {
    ticker?: string
    symbol?: string
    subName?: string
    name?: string
    logo?: string | null
    product?: number | string | null
    split_rate?: number | string
    cash_amount?: string
    balance?: string
    total_amount?: string
    ex_dividend_date?: string
    pay_date?: string
    dividendPerShareText?: string
    splitRatioText?: string
    sharesHeldText?: string
    totalAmountText?: string
    totalAmountColorClassName?: string
    recordDate?: string
    executionDate?: string
}

export type DividendEventCardProps = {
    item?: DividendStockItem | null
    onPress?: (stock: DividendStockItem) => void
    variant?: 'card' | 'list'
    showRegisteredFields?: boolean
    showTopMargin?: boolean
}

const getScaledUnitWidth = (): number => {
    const w = proportStyles.w1.width
    return typeof w === 'number' ? w : 0
}

const getScaledSize = (size: number): number => getScaledUnitWidth() * size

const spotIconStyles = StyleSheet.create({
    iconWrapper: {
        width: getScaledSize(38),
        height: getScaledSize(38),
        borderRadius: getScaledSize(50),
        overflow: 'visible',
    },
})

const fallbackTranslations: Record<string, string> = {
    stonks_dividend_registered_position: '登记仓位',
}

const translateWithFallback = (t: (key: string) => string, key: string): string => {
    const translated = t(key)
    return translated === key ? fallbackTranslations[key] || key : translated
}

export default function DividendEventCard({
    item,
    onPress,
    variant = 'card',
    showRegisteredFields = false,
    showTopMargin = true,
}: DividendEventCardProps) {
    const { t } = useTranslation()
    const stock: DividendStockItem = item ?? {}
    const badgeSymbol = useMemo(() => {
        const s = String(stock.ticker || stock.symbol || stock.name || '?').trim()
        return s || '?'
    }, [stock.ticker, stock.symbol, stock.name])

    const splitRateText = useMemo(() => {
        if (stock.splitRatioText) return stock.splitRatioText
        const splitRate = Number(stock.split_rate || 0)
        return splitRate === 0 ? '--' : `${truncateDecimalTrimZero(splitRate * 100, 2)}%`
    }, [stock.splitRatioText, stock.split_rate])

    const dividendPerShareText = stock.dividendPerShareText || stock.cash_amount || '--'
    const totalAmountText =
        stock.totalAmountText || `$${formatNumberWithCommasFixed2(stock.total_amount, '0.00')}`
    const totalAmountColorClassName = stock.totalAmountColorClassName || 'text-[--color-text-up]'
    const recordDate = stock.recordDate || stock.ex_dividend_date || '--'
    const executionDate = stock.executionDate || stock.pay_date || '--'

    const containerClassName =
        variant === 'list'
            ? 'border-b border-[--color-border-header]'
            : 'border border-[--color-background-primary100] rounded-[16px] w-full'

    const containerStyle =
        variant === 'list'
            ? [proportStyles.pb16, proportStyles.mb16]
            : [proportStyles.p16, showTopMargin ? proportStyles.mt16 : null]

    const handlePress = useCallback(() => {
        onPress?.(stock)
    }, [onPress, stock])

    return (
        <Pressable className={containerClassName} style={containerStyle} onPress={handlePress}>
            <View className="flex-row items-center" style={proportStyles.gap8}>
                <View className="items-center justify-center" style={spotIconStyles.iconWrapper}>
                    <Blurred3DBadge
                        src={stock.logo || null}
                        symbol={badgeSymbol}
                        product={stock.product}
                        containerSize={getScaledSize(30)}
                        size={getScaledSize(30)}
                        circular
                    />
                </View>
                <View className="flex-1 min-w-0">
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text]"
                        style={proportStyles.fs14}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                    >
                        {stock.name || '--'}
                    </AppText>
                    {stock.subName ? (
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={proportStyles.fs12}
                            numberOfLines={1}
                            ellipsizeMode="tail"
                        >
                            {stock.subName}
                        </AppText>
                    ) : null}
                </View>
            </View>

            <View className="flex-row items-center justify-between" style={proportStyles.mt12}>
                <AppText className="text-[--color-text-subtle]" style={proportStyles.fs12}>
                    {t('stonks_dividend_per_share')}
                </AppText>
                <AppText className="text-[--color-text-subtle]" style={proportStyles.fs12}>
                    {t('stonks_split_ratio')}
                </AppText>
            </View>
            <View className="flex-row items-center justify-between" style={proportStyles.mt4}>
                <AppText
                    fontFamily="medium"
                    className={
                        dividendPerShareText === '--'
                            ? 'text-[--color-text]'
                            : 'text-[--color-text-up]'
                    }
                    style={proportStyles.fs14}
                >
                    {dividendPerShareText}
                </AppText>
                <AppText
                    fontFamily="medium"
                    className={
                        splitRateText === '--' ? 'text-[--color-text]' : 'text-[--color-text-up]'
                    }
                    style={proportStyles.fs14}
                >
                    {splitRateText}
                </AppText>
            </View>

            {showRegisteredFields ? (
                <>
                    <View
                        className="flex-row items-center justify-between"
                        style={proportStyles.mt16}
                    >
                        <AppText className="text-[--color-text-subtle]" style={proportStyles.fs12}>
                            {translateWithFallback(t, 'stonks_dividend_registered_position')}
                        </AppText>
                        <AppText className="text-[--color-text-subtle]" style={proportStyles.fs12}>
                            {t('swaptrade_token_detail_label_pnl')}
                        </AppText>
                    </View>
                    <View
                        className="flex-row items-center justify-between"
                        style={proportStyles.mt4}
                    >
                        <AppText className="text-[--color-text]" style={proportStyles.fs14}>
                            {stock.sharesHeldText || stock.balance || '--'}
                        </AppText>
                        <AppText className={totalAmountColorClassName} style={proportStyles.fs14}>
                            {totalAmountText}
                        </AppText>
                    </View>
                </>
            ) : null}

            <View className="flex-row items-center justify-between" style={proportStyles.mt16}>
                <AppText className="text-[--color-text-subtle]" style={proportStyles.fs12}>
                    {t('stonks_record_date')}
                </AppText>
                <AppText className="text-[--color-text-subtle]" style={proportStyles.fs12}>
                    {t('stonks_execution_date')}
                </AppText>
            </View>
            <View className="flex-row items-center justify-between" style={proportStyles.mt4}>
                <AppText className="text-[--color-text]" style={proportStyles.fs14}>
                    {recordDate}
                </AppText>
                <AppText className="text-[--color-text]" style={proportStyles.fs14}>
                    {executionDate}
                </AppText>
            </View>
        </Pressable>
    )
}
