import React from 'react'
import { View } from 'react-native'
import SettingRow from '@/components/SettingRow'
import Button from '@/components/Button'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@/utils/utils'
import { scale, verticalScale } from '@/utils/size-matters'
export default function Stonk100Abstract({ handleTradePress, summary = {} }) {
    const { t } = useTranslation()
    return (
        <View className="flex flex-col justify-between flex-1">
            <View className="flex flex-col gap-[16px] px-4">
                <View className="w-full border border-[--color-border-line] rounded-[8px]">
                    <SettingRow
                        leftContent={{
                            value: t('stonks_opening_price'),
                            weight: 'bold',
                            color: 'primary',
                        }}
                        rightContent={{
                            value: '$' + summary?.open,
                            weight: 'bold',
                            color: 'primary',
                        }}
                        className="p-4 border-b border-[--color-border-line]"
                    />
                    <SettingRow
                        leftContent={{
                            value: t('stonks_previous_closing_price'),
                            weight: 'bold',
                            color: 'primary',
                        }}
                        rightContent={{
                            value: '$' + summary?.preclose,
                            weight: 'bold',
                            color: 'primary',
                        }}
                        className="p-4 border-b border-[--color-border-line]"
                    />
                    <SettingRow
                        leftContent={{
                            value: t('stonks_daily_price_range'),
                            weight: 'bold',
                            color: 'primary',
                        }}
                        rightContent={{
                            value: '$' + summary?.open + ' - ' + '$' + summary?.preclose,
                            weight: 'bold',
                            color: 'primary',
                        }}
                        className="p-4 border-b border-[--color-border-line]"
                    />
                    {/* <SettingRow
                        leftContent={{ value: '成交量', weight: 'bold', color: 'primary' }}
                        rightContent={{ value: '39.83M', weight: 'bold', color: 'primary' }}
                        className="p-4"
                    /> */}
                </View>
                <View className="w-full border border-[--color-border-line] rounded-[8px]">
                    <SettingRow
                        leftContent={{
                            value: t('commonall_filter_title_market_cap'),
                            weight: 'bold',
                            color: 'primary',
                        }}
                        rightContent={{
                            value: '$' + formatNumber(summary?.marketcap),
                            weight: 'bold',
                            color: 'primary',
                        }}
                        className="p-4 border-b border-[--color-border-line]"
                    />
                    <SettingRow
                        leftContent={{
                            value: t('stonks_shares'),
                            weight: 'bold',
                            color: 'primary',
                        }}
                        rightContent={{
                            value: formatNumber(summary?.share),
                            weight: 'bold',
                            color: 'primary',
                        }}
                        className="p-4 border-b border-[--color-border-line]"
                    />
                    <SettingRow
                        leftContent={{
                            value: t('commonall_filter_title_volume'),
                            weight: 'bold',
                            color: 'primary',
                        }}
                        rightContent={{
                            value: '$' + formatNumber(summary?.volume),
                            weight: 'bold',
                            color: 'primary',
                        }}
                        className="p-4 border-b border-[--color-border-line]"
                    />
                    <SettingRow
                        leftContent={{
                            value: t('stonks_token_circulating_supply'),
                            weight: 'bold',
                            color: 'primary',
                        }}
                        rightContent={{
                            value: formatNumber(Math.abs(summary?.todaysChange, 2)),
                            weight: 'bold',
                            color: 'primary',
                        }}
                        className="p-4"
                    />
                </View>
            </View>

            <View
                className="border-t border-[--color-border-line]"
                style={{ paddingTop: verticalScale(16), paddingHorizontal: scale(16) }}
            >
                <Button
                    title={t('commonall_modal_btn_trade')}
                    type="black"
                    isRounded
                    fontColor="--color-text-high"
                    onPress={() => {
                        handleTradePress()
                    }}
                ></Button>
            </View>
        </View>
    )
}
