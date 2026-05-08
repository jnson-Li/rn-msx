import React, { useMemo, useCallback } from 'react'
import { View, Pressable } from 'react-native'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import { truncateDecimalTrimZero } from '@/utils/utils'
import { ps } from '@/utils/size-matters'
import { proportStyles } from '@/styles/proportStyles'

export default function DividendEventCard({
    item,
    onPress,
    variant = 'card', // card | list
    showPnl = false,
    showTopMargin = true,
}) {
    const { t } = useTranslation()
    const stock = item || {}
    const fallbackText = useMemo(() => {
        const source = String(stock?.ticker || stock?.name || '?').trim()
        return source ? source.charAt(0).toUpperCase() : '?'
    }, [stock?.ticker, stock?.name])

    const splitRateText = useMemo(() => {
        const splitRate = Number(stock?.split_rate || 0)
        return splitRate === 0 ? '--%' : `${truncateDecimalTrimZero(splitRate * 100, 2)}%`
    }, [stock?.split_rate])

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
                {stock?.logo ? (
                    <Image
                        source={stock.logo}
                        style={{ width: ps(28), height: ps(28), borderRadius: ps(14) }}
                        contentFit="contain"
                        cachePolicy="disk"
                    />
                ) : (
                    <View className="w-[28px] h-[28px] rounded-[14px] bg-[--background-color-avatar] items-center justify-center">
                        <AppText className="text-[--color-text-subtle]" style={proportStyles.fs12}>
                            {fallbackText}
                        </AppText>
                    </View>
                )}
                <View className="flex-1 min-w-0">
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text]"
                        style={proportStyles.fs14}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                    >
                        {stock?.name || '--'}
                    </AppText>
                </View>
            </View>

            <AppText  className="text-[--color-text-subtle]" style={[proportStyles.fs12, proportStyles.mt12]}>
                {t('stonks_dividend_per_share')} / {t('stonks_split_ratio')}
            </AppText>
            <AppText fontFamily="medium" className="text-[--color-text-up]" style={[proportStyles.fs14, proportStyles.mt4]}>
                {stock?.cash_amount || '--'} / {splitRateText}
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
                    {stock?.balance || '0'}
                </AppText>
                <AppText className="text-[--color-text-up]" style={proportStyles.fs14}>
                    {showPnl ? '+' : ''}${stock?.total_amount || '0'}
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
                    {stock?.ex_dividend_date || '--'}
                </AppText>
                <AppText className="text-[--color-text]" style={proportStyles.fs14}>
                    {stock?.pay_date || '--'}
                </AppText>
            </View>
        </Pressable>
    )
}
