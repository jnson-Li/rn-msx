import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { View } from 'react-native'
import { useTranslation } from 'react-i18next'

import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import AppText from '@/components/AppText'
import { proportStyles } from '@/styles/proportStyles'
import TradePerpetualBadge from '@/features/trade/shared/components/TradePerpetualBadge'

const SIDE_META = {
    long: {
        badgeClassName: 'bg-[--color-text-up]',
        badgeTextKey: 'contract_position_open_long',
        titleLimitKey: 'stonks_limit_order_buy',
        titleMarketKey: 'stonks_market_order_buy',
        buttonTitleKey: 'swaptrade_token_detail_text_buy',
        buttonColor: '#00C805',
    },
    short: {
        badgeClassName: 'bg-[--color-text-down]',
        badgeTextKey: 'contract_position_open_short',
        titleLimitKey: 'stonks_limit_order_sell',
        titleMarketKey: 'stonks_market_order_sell',
        buttonTitleKey: 'commonall_enterfield_title_sell',
        buttonColor: '#FF5000',
    },
}

function TradeContractSubmitDialog({ side = 'long', summary, onConfirm }, ref) {
    const { t } = useTranslation()
    const bottomSheetRef = useRef(null)
    const [submitting, setSubmitting] = useState(false)
    const meta = SIDE_META[side] || SIDE_META.long
    const orderType = summary?.orderType || 'market'

    useImperativeHandle(ref, () => ({
        open: () => bottomSheetRef.current?.open(),
        close: () => bottomSheetRef.current?.close(),
    }))

    return (
        <BottomCard ref={bottomSheetRef}>
            <View
                className="flex-col"
                style={[proportStyles.gap20, proportStyles.mb20, proportStyles.pt12]}
            >
                {/* <AppText
                    fontFamily="medium"
                    className="text-[--color-text] font-[600]"
                    style={proportStyles.fs16}
                >
                    {orderType === 'limit' ? t(meta.titleLimitKey) : t(meta.titleMarketKey)}
                </AppText> */}

                <View className="flex-row items-center" style={proportStyles.gap8}>
                    <View
                        className={meta.badgeClassName}
                        style={[
                            proportStyles.pb2,
                            proportStyles.pt1,
                            proportStyles.ph4,
                            proportStyles.br4,
                        ]}
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[#fff] text-center font-[600]"
                            style={proportStyles.fs12}
                        >
                            {t(meta.badgeTextKey)}
                        </AppText>
                    </View>

                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] font-[500]"
                        style={[proportStyles.fs16, proportStyles.lh20]}
                        useFontForAllLanguages
                    >
                        {summary?.displaySymbol}
                    </AppText>

                    <TradePerpetualBadge />

                    <View
                        style={[proportStyles.ph6, proportStyles.pv2, proportStyles.br4]}
                        className={
                            side === 'long'
                                ? 'bg-[--color-bg-green-t12]'
                                : 'bg-[--color-bg-orange-t12]'
                        }
                    >
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize12}
                            className={
                                side === 'long'
                                    ? 'text-[--color-text-up] font-[500]'
                                    : 'text-[--color-text-down] font-[500]'
                            }
                        >
                            {summary?.marginModeLabel}
                            {summary?.leverageLabel}
                        </AppText>
                    </View>
                </View>

                <View className="flex-col" style={proportStyles.gap8}>
                    <SummaryRow
                        label={t('investment_price')}
                        value={
                            orderType === 'limit'
                                ? `${summary?.priceText || '--'} USDT`
                                : t('swaptrade_modal_dialog_option_market')
                        }
                    />
                    <SummaryRow
                        label={summary?.quantityLabel}
                        value={summary?.quantityText || '--'}
                    />
                    <SummaryRow label={t('stonks_margin')} value={summary?.marginText || '--'} />
                </View>
            </View>

            <View className="border-t border-[--color-background-primary100] pt-[20px]">
                <Button
                    title={t(meta.buttonTitleKey)}
                    type={side === 'long' ? 'green' : 'red'}
                    style={{ backgroundColor: meta.buttonColor }}
                    isRounded
                    fontColor="--bg-color"
                    onPress={async () => {
                        if (submitting) return
                        setSubmitting(true)
                        try {
                            const shouldClose = await onConfirm?.()
                            if (shouldClose !== false) {
                                bottomSheetRef.current?.close()
                            }
                        } finally {
                            setSubmitting(false)
                        }
                    }}
                />
            </View>
        </BottomCard>
    )
}

function SummaryRow({ label, value }) {
    return (
        <View className="flex-row items-center justify-between">
            <AppText
                fontFamily="medium"
                className="text-[--color-text-subtle] font-[400]"
                style={proportStyles.fs14}
            >
                {label}
            </AppText>
            <AppText
                fontFamily="medium"
                className="text-[--color-text] font-[600]"
                style={proportStyles.fs14}
                useFontForAllLanguages
            >
                {value}
            </AppText>
        </View>
    )
}

export default forwardRef(TradeContractSubmitDialog)
