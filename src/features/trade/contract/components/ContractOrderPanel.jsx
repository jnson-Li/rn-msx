import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import AppText from '@/components/AppText'
import { createStockContractOrder } from '@/api/contract'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { useToast } from '@/hooks/useToast.jsx'
import TradeAmountSlider from '@/features/trade/shared/components/TradeAmountSlider'
import TradeBalanceRow from '@/features/trade/shared/components/TradeBalanceRow'
import TradeInfoRow from '@/features/trade/shared/components/TradeInfoRow'
import TradePriceInputRow from '@/features/trade/shared/components/TradePriceInputRow'
import TradeSubmitButton from '@/features/trade/shared/components/TradeSubmitButton'
import { useDepositAction } from '@/features/trade/shared/hooks/useDepositAction'
import { useTradeContractQuantityUnit } from '@/features/trade/shared/context/TradeRealtimeContext'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'
import ContractOrderBookContainer from '@/features/trade/contract/components/ContractOrderBookContainer'
import ContractOrderTypeSelect from '@/features/trade/contract/components/ContractOrderTypeSelect'
import ContractQuantityInputRow from '@/features/trade/contract/components/ContractQuantityInputRow'
import ContractTakeProfitStopLossSection from '@/features/trade/contract/components/ContractTakeProfitStopLossSection'
import { useContractOrderCalculations } from '@/features/trade/contract/hooks/useContractOrderCalculations'
import { useContractWsVersion } from '@/features/trade/shared/hooks/useContractWsVersion'
import TradeContractSubmitDialog from '@/features/trade/contract/components/TradeContractSubmitDialog'
import AvailableBalanceBottomSheet from '@/features/trade/contract/components/AvailableBalanceBottomSheet'
import CardBindingPop from '@/views/accont/components/CardBindingPop'
import DashedUnderlineText from '@/views/home/components/DashedUnderlineText'
import { formatDecimalInput, formatNumberWithCommasFixed2, truncateDecimals } from '@/utils/utils'

import FeeDeduction from '@/components/FeeDeductionSheet'

const scaleUp = (size) => proportionalScale(size)
const AMOUNT_PRECISION = 2
const scaleUpFont = (size) => proportionalFontScale(size)

export default function ContractOrderPanel({
    quantityUnit,
    form,
    accountState,
    limitOrdersState,
    currentPrice,
    holdMarginRate,
    displaySymbol,
    marginModeLabel,
    symbol,
    contractType,
    pricePrecision = 2,
    volPrecision = 3,
}) {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const userInfo = useSelector((state) => state.user.userInfo)
    const { requireLogin, isLoggedIn } = useRequireLogin()
    const { handleDepositPress, bindCardPopProps } = useDepositAction()
    const toast = useToast()
    const [tradeColumnHeight, setTradeColumnHeight] = useState(0)
    const longDialogRef = useRef(null)
    const shortDialogRef = useRef(null)
    const quantityInputRef = useRef(null)
    const sliderRef = useRef(null)
    const availableBottomSheetRef = useRef(null)
    const { setContractOrderQuantityUnit } = useTradeContractQuantityUnit()
    const { isV2 } = useContractWsVersion(symbol)

    const useMsxFeeFromPreference = Boolean(userInfo?.preference?.useMsxFee)
    const [useMsxFee, setUseMsxFee] = useState(useMsxFeeFromPreference)

    useEffect(() => {
        setUseMsxFee(Boolean(userInfo?.preference?.useMsxFee))
    }, [userInfo?.preference?.useMsxFee])

    const handleQuantityUnitChange = useCallback(
        (nextUnit) => {
            // 下单区切换时同时更新共享单位，驱动持仓区和其他合约页一起同步。
            form.handleQuantityUnitChange?.(nextUnit)
            setContractOrderQuantityUnit?.(nextUnit)
            sliderRef.current?.reset?.()
        },
        [form.handleQuantityUnitChange, setContractOrderQuantityUnit],
    )

    const handleQuantityChange = useCallback(
        (text) => {
            const precision = form.quantityUnit === 'USDT' ? AMOUNT_PRECISION : volPrecision
            form.handleQuantityChange?.(formatDecimalInput(text, precision))
        },
        [form.handleQuantityChange, form.quantityUnit, volPrecision],
    )

    const calculations = useContractOrderCalculations({
        form,
        accountState,
        currentPrice,
        holdMarginRate,
        quantityPrecision: volPrecision,
    })

    const hasQuantity = !!form.quantity && Number(form.quantity) > 0
    const availableBalance = accountState?.availableBalance || 0
    const requiredMarginForComparison = calculations.displayRequiredMargin
    const isInsufficientBalance = hasQuantity && requiredMarginForComparison > availableBalance
    const isSubmitDisabled = isLoggedIn && isInsufficientBalance
    const shouldShowLiquidationPrice = isLoggedIn && calculations.shouldShowLiquidation

    const handleButtonPress = (dialogRef, side) => {
        if (!isLoggedIn) {
            requireLogin(() => {})
            return
        }

        if (!hasQuantity) {
            quantityInputRef.current?.focus()
            return
        }

        if (isInsufficientBalance) return

        if (userInfo?.preference?.contract_alert === 0) {
            handleSubmit(side)
            return
        }

        dialogRef.current?.open()
    }

    const submitSummary = useMemo(() => {
        const rawPrice = form.price || currentPrice
        const priceText =
            rawPrice == null || rawPrice === '' ? '--' : truncateDecimals(rawPrice, pricePrecision)

        return {
            orderType: form.orderType,
            displaySymbol,
            marginModeLabel,
            leverageLabel: `${form.leverage || 1}X`,
            priceText,
            quantityLabel:
                form.quantityUnit === 'USDT'
                    ? t('swaptrade_input_placeholder_label_total')
                    : t('swaptrade_input_placeholder_label_amount'),
            quantityText:
                form.quantity && form.quantityUnit
                    ? `${formatNumberWithCommasFixed2(form.quantity, '0.00', 2)} ${form.quantityUnit}`
                    : '--',
            marginText: calculations.marginDisplayText,
            tpSlEnabled: form.tpSlEnabled,
            stopProfitSummary:
                form.takeProfitPrice?.trim() && form.tpSlEnabled
                    ? `${form.takeProfitPrice.trim()} USDT`
                    : null,
            stopLossSummary:
                form.stopLossPrice?.trim() && form.tpSlEnabled
                    ? `${form.stopLossPrice.trim()} USDT`
                    : null,
        }
    }, [
        calculations.marginDisplayText,
        currentPrice,
        displaySymbol,
        form,
        marginModeLabel,
        pricePrecision,
        t,
    ])

    const handleSubmit = async (side) => {
        const runSubmit = async () => {
            const priceValue = Number(form.price)
            const quantityValue = Number(form.quantity)

            if (form.orderType === 'limit' && (!priceValue || priceValue <= 0)) {
                toast.show({
                    message: t('contract_valid_price'),
                    type: 'warning',
                })
                return false
            }

            if (!quantityValue || quantityValue <= 0) {
                toast.show({
                    message: t('contract_valid_amount'),
                    type: 'warning',
                })
                return false
            }

            if (requiredMarginForComparison > availableBalance) {
                toast.show({
                    message: `${form.quantityUnit} ${t('stonks_insufficient_balance')}`,
                    type: 'warning',
                })
                return false
            }

            const params = {
                symbol,
                orderType: form.orderType === 'limit' ? 1 : 2,
                openType: 1,
                marginMode: form.marginMode,
                side: side === 'long' ? 1 : 2,
                leverage: Number(form.leverage) || 1,
                coType: contractType,
                useMsxFee,
            }

            if (form.orderType === 'limit') {
                params.price = Number(form.price)
            }

            if (form.quantityUnit === 'USDT') {
                params.amt = calculations.totalAmount
            } else {
                params.vol = Number(form.quantity)
            }

            if (form.tpSlEnabled) {
                const tp = Number(form.takeProfitPrice)
                if (form.takeProfitPrice?.trim() && !Number.isNaN(tp) && tp > 0) {
                    params.stopProfitPrice = tp
                }
                const sl = Number(form.stopLossPrice)
                if (form.stopLossPrice?.trim() && !Number.isNaN(sl) && sl > 0) {
                    params.stopLossPrice = sl
                }
            }

            try {
                const res = await createStockContractOrder(params, { isV2 })
                if (res?.extra?.code === 0) {
                    toast.show({
                        message:
                            form.orderType === 'limit'
                                ? t('stonks_order_placed')
                                : t('stonks_contract_trade_successful'),
                        type: 'success',
                    })
                    await Promise.all([accountState?.refresh?.(), limitOrdersState?.refresh?.()])
                    form.resetAmountSelection?.()
                    form.setQuantity?.('')
                    sliderRef.current?.reset()
                    return true
                }

                toast.show({
                    message: res?.extra?.msg || t('trade_contract_trade_failed'),
                })
                return false
            } catch (error) {
                console.warn('[ContractOrderPanel] submit failed:', error)
                toast.show({
                    message: t('trade_contract_trade_failed'),
                })
                return false
            }
        }

        return await runSubmit()
    }

    return (
        <View style={styles.container}>
            <View style={styles.columns}>
                <View
                    style={styles.tradeColumn}
                    onLayout={(event) => {
                        const nextHeight = Math.ceil(event.nativeEvent.layout.height)
                        if (nextHeight > 0 && nextHeight !== tradeColumnHeight) {
                            setTradeColumnHeight(nextHeight)
                        }
                    }}
                >
                    <ContractOrderTypeSelect
                        value={form.orderType}
                        title={t('rwa_order_type_title')}
                        options={form.orderTypeOptions}
                        onChange={form.handleOrderTypeChange}
                    />

                    {form.orderType === 'limit' ? (
                        <TradePriceInputRow
                            value={form.price}
                            unit="USDT"
                            pricePrecision={pricePrecision}
                            onChangeText={form.handlePriceChange}
                            onBestPricePress={form.handleBestPricePress}
                        />
                    ) : (
                        <View
                            style={styles.placeholderCard}
                            className="bg-[--background-color-bg-rh]"
                        >
                            <AppText
                                className="text-[--color-text-subtle]"
                                style={styles.placeholderText}
                                fontFamily="regular"
                            >
                                {t('swaptrade_modal_dialog_option_market')}
                            </AppText>
                        </View>
                    )}

                    <ContractQuantityInputRow
                        ref={quantityInputRef}
                        value={form.quantity}
                        unit={form.quantityUnit}
                        unitOptions={quantityUnit ? ['USDT', quantityUnit] : ['USDT']}
                        label={
                            form.quantityUnit === 'USDT'
                                ? t('rwa_currency_unit_amt')
                                : t('rwa_currency_unit_qty')
                        }
                        title={t('rwa_currency_unit_title')}
                        onChangeText={handleQuantityChange}
                        onUnitChange={handleQuantityUnitChange}
                    />

                    <TradeAmountSlider
                        ref={sliderRef}
                        onStageChange={form.handleSliderStageChange}
                        onPercentChange={form.handleSliderPercentChange}
                    />

                    <View style={styles.infoWrap}>
                        <TradeBalanceRow
                            labelElement={
                                <Pressable onPress={() => availableBottomSheetRef.current?.open()}>
                                    <DashedUnderlineText
                                        subtle
                                        style={{ marginBottom: scaleUp(2) }}
                                    >
                                        {t('account_asset_available')}
                                    </DashedUnderlineText>
                                </Pressable>
                            }
                            value={accountState?.availableBalanceText || '0.00 USDT'}
                            showDeposit
                            onDepositPress={handleDepositPress}
                        />
                    </View>

                    {/* 手续费抵扣 */}
                    <FeeDeduction
                        symbol={symbol}
                        displaySymbol={displaySymbol}
                        isSpot={false}
                        enabled={useMsxFee}
                        onChange={setUseMsxFee}
                        coType={contractType}
                    />

                    <AvailableBalanceBottomSheet
                        ref={availableBottomSheetRef}
                        availableBalance={accountState?.availableBalance}
                        availableBalanceText={accountState?.availableBalanceText}
                        remainingTrialFund={accountState?.remainingTrialFund}
                        remainingTrialFundText={accountState?.remainingTrialFundText}
                    />

                    <ContractTakeProfitStopLossSection
                        enabled={form.tpSlEnabled}
                        onEnabledChange={form.handleTpSlEnabledChange}
                        takeProfitPrice={form.takeProfitPrice}
                        stopLossPrice={form.stopLossPrice}
                        onTakeProfitChange={form.handleTakeProfitPriceChange}
                        onStopLossChange={form.handleStopLossPriceChange}
                        pricePrecision={pricePrecision}
                    />

                    <View style={styles.tradeInfoRow}>
                        {shouldShowLiquidationPrice && (
                            <TradeInfoRow
                                label={t('stonks_liquidation_price')}
                                value={calculations.liquidationPrices.longPrice}
                            />
                        )}
                        <TradeInfoRow
                            label={t('commonall_enterfield_btn_max')}
                            value={calculations.maxDisplayText}
                        />
                        <TradeInfoRow
                            label={t('stonks_margin')}
                            value={calculations.marginDisplayText}
                            style={{ marginBottom: 0 }}
                        />
                    </View>
                    <TradeSubmitButton
                        title={
                            !isLoggedIn
                                ? `${t('commonall_modal_btn_sign_in')}/${t('commonall_modal_btn_log_in')}`
                                : isInsufficientBalance
                                  ? `USDT ${t('stonks_insufficient_balance')}`
                                  : t('stonks_buy_long')
                        }
                        variant="buy"
                        theme={theme}
                        disabled={isSubmitDisabled}
                        onPress={() => handleButtonPress(longDialogRef, 'long')}
                    />

                    <View style={styles.tradeInfoRow}>
                        {shouldShowLiquidationPrice && (
                            <TradeInfoRow
                                label={t('stonks_liquidation_price')}
                                value={calculations.liquidationPrices.shortPrice}
                            />
                        )}
                        <TradeInfoRow
                            label={t('commonall_enterfield_btn_max')}
                            value={calculations.maxDisplayText}
                        />
                        <TradeInfoRow
                            label={t('stonks_margin')}
                            value={calculations.marginDisplayText}
                            style={{ marginBottom: 0 }}
                        />
                    </View>

                    <TradeSubmitButton
                        title={
                            !isLoggedIn
                                ? `${t('commonall_modal_btn_sign_in')}/${t('commonall_modal_btn_log_in')}`
                                : isInsufficientBalance
                                  ? `USDT ${t('stonks_insufficient_balance')}`
                                  : t('stonks_sell_short')
                        }
                        variant="sell"
                        theme={theme}
                        disabled={isSubmitDisabled}
                        onPress={() => handleButtonPress(shortDialogRef, 'short')}
                    />
                </View>

                <View style={styles.orderBookColumn}>
                    <ContractOrderBookContainer
                        height={tradeColumnHeight}
                        symbol={symbol}
                        contractType={contractType}
                        amountSymbolUnit={quantityUnit ?? 'USDT'}
                        pricePrecision={pricePrecision}
                    />
                </View>
            </View>
            <TradeContractSubmitDialog
                ref={longDialogRef}
                side="long"
                summary={submitSummary}
                onConfirm={() => handleSubmit('long')}
            />
            <TradeContractSubmitDialog
                ref={shortDialogRef}
                side="short"
                summary={submitSummary}
                onConfirm={() => handleSubmit('short')}
            />
            <CardBindingPop
                open={bindCardPopProps.open}
                presentKey={bindCardPopProps.presentKey}
                onClose={bindCardPopProps.onClose}
                onConfirm={bindCardPopProps.onConfirm}
                content={t(bindCardPopProps.contentKey)}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: scaleUp(16),
        paddingTop: scaleUp(8),
    },
    columns: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: scaleUp(14),
    },
    tradeColumn: {
        width: '60%',
        flexShrink: 1,
        minWidth: 0,
        overflow: 'hidden',
    },
    orderBookColumn: {
        width: '40%',
        flexShrink: 1,
        minWidth: 0,
    },

    placeholderCard: {
        minHeight: scaleUp(40),
        borderRadius: scaleUp(8),
        justifyContent: 'center',
        paddingHorizontal: scaleUp(14),
        marginTop: scaleUp(8),
    },
    placeholderText: {
        fontSize: scaleUpFont(14),
        fontWeight: '500',
    },
    infoWrap: {
        // marginTop: scaleUp(8),
    },
    tradeInfoRow: {
        marginTop: scaleUp(12),
    },
})
