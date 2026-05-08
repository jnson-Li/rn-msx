import React, { useMemo, useCallback } from 'react'
import { View, Pressable, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import Blurred3DBadge from '@/components/Blurred3DImage'
import { truncateDecimalTrimZero } from '@/utils/utils'
import { proportStyles } from '@/styles/proportStyles'

export type DividendStockItem = {
    ticker?: string
    symbol?: string
    name?: string
    logo?: string | null
    product?: number | string | null
    split_rate?: number | string
    cash_amount?: string
    balance?: string
    total_amount?: string
    ex_dividend_date?: string
    pay_date?: string
}

export type DividendEventCardProps = {
    item?: DividendStockItem | null
    onPress?: (stock: DividendStockItem) => void
    variant?: 'card' | 'list'
    showPnl?: boolean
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

export default function DividendEventCard({
    item,
    onPress,
    variant = 'card',
    showPnl = false,
    showTopMargin = true,
}: DividendEventCardProps) {
    const { t } = useTranslation()
    const stock: DividendStockItem = item ?? {}
    const badgeSymbol = useMemo(() => {
        const s = String(stock.ticker || stock.symbol || stock.name || '?').trim()
        return s || '?'
    }, [stock.ticker, stock.symbol, stock.name])

    const splitRateText = useMemo(() => {
        const splitRate = Number(stock.split_rate || 0)
        return splitRate === 0 ? '--%' : `${truncateDecimalTrimZero(splitRate * 100, 2)}%`
    }, [stock.split_rate])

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
                <View
                    className="items-center justify-center bg-[--color-background-primary100]"
                    style={spotIconStyles.iconWrapper}
                >
                    <Blurred3DBadge
                        src={stock.logo || null}
                        symbol={badgeSymbol}
                        product={stock.product}
                        containerSize={getScaledSize(30)}
                        size={getScaledSize(22)}
                        bgRadius={8}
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
                </View>
            </View>

            <AppText
                className="text-[--color-text-subtle]"
                style={[proportStyles.fs12, proportStyles.mt12]}
            >
                {t('stonks_dividend_per_share')} / {t('stonks_split_ratio')}
            </AppText>
            <AppText
                fontFamily="medium"
                className="text-[--color-text-up]"
                style={[proportStyles.fs14, proportStyles.mt4]}
            >
                {stock.cash_amount || '--'} / {splitRateText}
            </AppText>

            <View className="flex-row items-center justify-between" style={proportStyles.mt16}>
                <AppText className="text-[--color-text-subtle]" style={proportStyles.fs12}>
                    {t('stonks_my_position')}
                </AppText>
                <AppText className="text-[--color-text-subtle]" style={proportStyles.fs12}>
                    {t('swaptrade_token_detail_label_pnl')}
                </AppText>
            </View>
            <View className="flex-row items-center justify-between" style={proportStyles.mt4}>
                <AppText className="text-[--color-text]" style={proportStyles.fs14}>
                    {stock.balance || '0'}
                </AppText>
                <AppText className="text-[--color-text-up]" style={proportStyles.fs14}>
                    {showPnl ? '+' : ''}${stock.total_amount || '0'}
                </AppText>
            </View>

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
                    {stock.ex_dividend_date || '--'}
                </AppText>
                <AppText className="text-[--color-text]" style={proportStyles.fs14}>
                    {stock.pay_date || '--'}
                </AppText>
            </View>
        </Pressable>
    )
}
