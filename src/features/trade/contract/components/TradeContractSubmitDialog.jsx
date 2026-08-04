import React, { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react'
import { Keyboard, Pressable, TouchableWithoutFeedback, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'

import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import AppText from '@/components/AppText'
import { Checkbox, CheckboxIcon, CheckboxIndicator } from '@/components/ui/checkbox'
import { CheckIcon } from '@/components/ui/icon'
import { proportStyles } from '@/styles/proportStyles'
import TradePerpetualBadge from '@/features/trade/shared/components/TradePerpetualBadge'
import { updateUserPreference } from '@/api/user-preference'
import { setUserInfo } from '@/store/slices/userslices'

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
    const dispatch = useDispatch()
    const { userInfo } = useSelector((state) => state.user)
    const bottomSheetRef = useRef(null)
    const [submitting, setSubmitting] = useState(false)
    const [dontShowAgain, setDontShowAgain] = useState(false)
    const meta = SIDE_META[side] || SIDE_META.long
    const orderType = summary?.orderType || 'market'

    const handleBottomChanges = useCallback((visible) => {
        if (!visible) {
            setDontShowAgain(false)
        }
    }, [])

    const disableContractAlert = useCallback(async () => {
        dispatch(
            setUserInfo({
                ...userInfo,
                preference: {
                    ...(userInfo?.preference || {}),
                    contract_alert: 0,
                },
            }),
        )

        try {
            await updateUserPreference({ contract_alert: 0 })
        } catch (error) {
            console.warn('[TradeContractSubmitDialog] sync disable preference failed:', error)
        }
    }, [dispatch, userInfo])

    useImperativeHandle(ref, () => ({
        open: () => bottomSheetRef.current?.open(),
        close: () => bottomSheetRef.current?.close(),
    }))

    return (
        <BottomCard ref={bottomSheetRef} handleChanges={handleBottomChanges}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
                <View>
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
                            <SummaryRow
                                label={t('stonks_margin')}
                                value={summary?.marginText || '--'}
                            />
                        </View>

                        <View
                            className="flex-row items-center"
                            style={[proportStyles.gap8, proportStyles.mt4]}
                        >
                            <Checkbox
                                value="contract-submit-alert"
                                size="sm"
                                isChecked={dontShowAgain}
                                onChange={setDontShowAgain}
                            >
                                <CheckboxIndicator
                                    className={
                                        dontShowAgain
                                            ? 'border-0 bg-[--color-text]'
                                            : 'border border-[--color-icon-subtle] bg-[--bg-color]'
                                    }
                                >
                                    <CheckboxIcon as={CheckIcon} className="text-[--bg-color]" />
                                </CheckboxIndicator>
                            </Checkbox>
                            <Pressable
                                onPress={() => setDontShowAgain((prev) => !prev)}
                                hitSlop={8}
                            >
                                <AppText
                                    fontFamily="regular"
                                    className="text-[--color-text]"
                                    style={proportStyles.fs14}
                                >
                                    {t('contract_open_confirm_dont_show_again')}
                                </AppText>
                            </Pressable>
                        </View>
                    </View>

                    <View className="border-t border-[--color-background-primary100] pt-[20px]">
                        <Button
                            title={t(meta.buttonTitleKey)}
                            type={side === 'long' ? 'green' : 'red'}
                            // style={{ backgroundColor: meta.buttonColor }}
                            isRounded
                            fontColor="#FFF"
                            onPress={async () => {
                                if (submitting) return
                                setSubmitting(true)
                                try {
                                    if (dontShowAgain) {
                                        void disableContractAlert()
                                    }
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
                </View>
            </TouchableWithoutFeedback>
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
