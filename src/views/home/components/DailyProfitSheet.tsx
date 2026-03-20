import React from 'react'
import { View, Text, ScrollView } from 'react-native'
import {
    Actionsheet,
    ActionsheetBackdrop,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet'
import { useTranslation } from 'react-i18next'
import translations from './multi-language'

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
    className?: string
}

const RowItem = ({ label, value, valueClassName = '', className = '' }: RowItemProps) => {
    return (
        <View className={`flex-row items-center justify-between ${className}`}>
            <Text className="text-[18px] font-semibold text-[--color-text]">{label}</Text>
            <Text className={`text-[18px] font-semibold text-[--color-text] ${valueClassName}`}>
                {value}
            </Text>
        </View>
    )
}

const SubRowItem = ({ label, value, valueClassName = '', className = '' }: RowItemProps) => {
    return (
        <View className={`flex-row items-center justify-between ${className}`}>
            <Text className="text-[16px] text-[--color-text-subtle]">{label}</Text>
            <Text className={`text-[16px] text-[--color-text] ${valueClassName}`}>{value}</Text>
        </View>
    )
}

export default function DailyProfitSheet({
    isOpen,
    onClose,
    startAsset = '$12,211.91',
    startTime = '2026/03/18 00:00(UTC+0)',
    endAsset = '$12,211.87',
    endTime = '2026/03/18 16:25(UTC+0)',
    netInflowAsset = '$56.91',
    depositAmount = '$12.91',
    withdrawAmount = '-$12.91',
    otherAmount = '$56.91',
    todayProfit = '-$0.04',
}: DailyProfitSheetProps) {
    const { i18n } = useTranslation()
    const currentLang = i18n.language || 'en'
    const t_local = translations[currentLang] || translations.en

    return (
        <Actionsheet isOpen={isOpen} snapPoints={[82]} onClose={onClose}>
            <ActionsheetBackdrop className="bg-black/60" />
            <ActionsheetContent className="flex-1 rounded-t-[28px] border-0 bg-[--bg-color] px-0">
                <ActionsheetDragIndicatorWrapper className="pt-2">
                    <ActionsheetDragIndicator className="mb-4 h-1.5 w-12 rounded-full bg-[--color-text-subtle]" />
                </ActionsheetDragIndicatorWrapper>

                <ScrollView
                    style={{ flex: 1, width: '100%' }}
                    contentContainerStyle={{
                        paddingHorizontal: 20,
                        paddingBottom: 36,
                    }}
                    showsVerticalScrollIndicator={false}
                >
                    <Text className="mb-10 text-center text-[20px] font-bold text-[--color-text]">
                        {t_local.stonks_today_profit_title}
                    </Text>

                    {/* 期初资产 */}
                    <View className="mb-8">
                        <RowItem
                            label={t_local.stonks_beginning_asset}
                            value={startAsset}
                            className="mb-2"
                        />
                        <Text className="text-[14px] text-[--color-text-subtle]">{startTime}</Text>
                    </View>

                    {/* 期末资产 */}
                    <View className="mb-8">
                        <RowItem
                            label={t_local.stonks_ending_asset}
                            value={endAsset}
                            className="mb-2"
                        />
                        <Text className="text-[14px] text-[--color-text-subtle]">{endTime}</Text>
                    </View>

                    <View className="mb-8 h-[1px] bg-[--border-color]" />

                    {/* 净流入资产 */}
                    <View className="mb-8">
                        <RowItem
                            label={t_local.stonks_net_inflow_asset}
                            value={netInflowAsset}
                            className="mb-6"
                        />

                        <SubRowItem
                            label={t_local.stonks_deposit}
                            value={depositAmount}
                            className="mb-4"
                        />

                        <SubRowItem
                            label={t_local.stonks_withdraw}
                            value={withdrawAmount}
                            valueClassName="text-[#FF6A1A]"
                            className="mb-4"
                        />

                        <SubRowItem label={t_local.stonks_other} value={otherAmount} />
                    </View>

                    <View className="mb-8 h-[1px] bg-[--border-color]" />

                    {/* 今日收益 */}
                    <View className="mb-8">
                        <RowItem
                            label={t_local.stonks_today_profit_title}
                            value={todayProfit}
                            valueClassName="text-[#FF6A1A]"
                            className="mb-5"
                        />

                        <Text className="mb-3 text-[14px] leading-[22px] text-[--color-text-subtle]">
                            {t_local.stonks_today_profit_formula_1}
                        </Text>
                        <Text className="text-[14px] leading-[22px] text-[--color-text-subtle]">
                            {t_local.stonks_today_profit_formula_2}
                        </Text>
                    </View>

                    <View className="mb-6 h-[1px] bg-[--border-color]" />

                    <Text className="text-[13px] leading-[20px] text-[--color-text-subtle] opacity-80">
                        {t_local.stonks_today_profit_disclaimer}
                    </Text>
                </ScrollView>
            </ActionsheetContent>
        </Actionsheet>
    )
}
