import React, { useEffect, useMemo, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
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
import { useTradeRealtime } from '@/features/trade/shared/context/TradeRealtimeContext'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'
import ContractOrderBook from '@/features/trade/contract/components/ContractOrderBook'
import ContractOrderTypeSelect from '@/features/trade/contract/components/ContractOrderTypeSelect'
import ContractQuantityInputRow from '@/features/trade/contract/components/ContractQuantityInputRow'
import ContractTakeProfitStopLossSection from '@/features/trade/contract/components/ContractTakeProfitStopLossSection'
import { useContractOrderCalculations } from '@/features/trade/contract/hooks/useContractOrderCalculations'
import { useContractOrderBookSteps } from '@/features/trade/contract/hooks/useContractOrderBookSteps'
import { useContractOrderBookSnapshot } from '@/features/trade/contract/hooks/useContractOrderBookSnapshot'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import ContractOrderBookStepSheet from '@/features/trade/contract/components/ContractOrderBookStepSheet'
import TradeContractSubmitDialog from '@/features/trade/contract/components/TradeContractSubmitDialog'
import CardBindingPop from '@/views/accont/components/CardBindingPop'

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

export default function ContractOrderPanel({
    orderBook,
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
}) {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const { requireLogin, isLoggedIn } = useRequireLogin()
    const { handleDepositPress, bindCardPopProps } = useDepositAction()
    const toast = useToast()
    const [tradeColumnHeight, setTradeColumnHeight] = useState(0)
    const longDialogRef = useRef(null)
    const shortDialogRef = useRef(null)
    const quantityInputRef = useRef(null)
    const orderBookStepSheetRef = useRef(null)
    const sliderRef = useRef(null)
    const {
        animatedStyle: orderBookArrowAnimatedStyle,
        openArrow: openOrderBookArrow,
        syncArrow: syncOrderBookArrow,
    } = useBottomSheetArrowAnimation()
    const { setOrderBookStepFilter, setContractOrderQuantityUnit } = useTradeRealtime()
    const { steps: orderBookSteps } = useContractOrderBookSteps({ symbol, contractType })
    // 设置当前订单簿价格精度步长
    const [orderBookPriceStep, setOrderBookPriceStep] = useState(null)

    useEffect(() => {
        if (!orderBookSteps.length) {
            setOrderBookPriceStep(null)
            return
        }
        setOrderBookPriceStep((prev) =>
            prev && orderBookSteps.includes(prev) ? prev : orderBookSteps[0],
        )
    }, [orderBookSteps])

    // step 变化时同步到 hook，让 WS 层只处理匹配的消息
    useEffect(() => {
        setOrderBookStepFilter(orderBookPriceStep)
    }, [orderBookPriceStep, setOrderBookStepFilter])

    useEffect(() => {
        setContractOrderQuantityUnit?.(form.quantityUnit)
    }, [form.quantityUnit, setContractOrderQuantityUnit])

    const orderBookPriceScaleLabel = orderBookPriceStep ?? orderBookSteps[0] ?? '--'
    const orderBookPriceScaleEnabled = orderBookSteps.length > 0

    const { orderBook: snapshotOrderBook } = useContractOrderBookSnapshot({
        symbol,
        contractType,
        step: orderBookPriceStep,
    })
    const effectiveOrderBook = useMemo(() => {
        if (!orderBookPriceStep) return null

        const realtimeAsks = orderBook?.asks ?? []
        const realtimeBids = orderBook?.bids ?? []
        const snapshotAsks = snapshotOrderBook?.asks ?? []
        const snapshotBids = snapshotOrderBook?.bids ?? []
        const hasRealtimeAsks = realtimeAsks.length > 0
        const hasRealtimeBids = realtimeBids.length > 0
        const hasRealtimeMidPrice = orderBook?.midPrice != null || orderBook?.midPriceSub != null

        return {
            ...snapshotOrderBook,
            ...orderBook,
            asks: hasRealtimeAsks ? realtimeAsks : snapshotAsks,
            bids: hasRealtimeBids ? realtimeBids : snapshotBids,
            midPrice: hasRealtimeMidPrice
                ? (orderBook?.midPrice ?? snapshotOrderBook?.midPrice ?? null)
                : (snapshotOrderBook?.midPrice ?? null),
            midPriceSub: hasRealtimeMidPrice
                ? (orderBook?.midPriceSub ??
                  orderBook?.midPrice ??
                  snapshotOrderBook?.midPriceSub ??
                  snapshotOrderBook?.midPrice ??
                  null)
                : (snapshotOrderBook?.midPriceSub ?? snapshotOrderBook?.midPrice ?? null),
        }
    }, [orderBook, orderBookPriceStep, snapshotOrderBook])

    // 根据 step 算出应保留的小数位数，例如 "0.01" → 2 位，"0.001" → 3 位
    const stepDecimals = useMemo(() => {
        if (!orderBookPriceStep) return null
        const str = String(orderBookPriceStep)
        const dot = str.indexOf('.')
        return dot === -1 ? 0 : str.length - dot - 1
    }, [orderBookPriceStep])

    // 按 step 精度格式化价格，去除多余尾零，如 "0.2500" → "0.25"
    const displayOrderBook = useMemo(() => {
        if (!effectiveOrderBook || stepDecimals == null) return effectiveOrderBook
        const fmt = (price) => Number(price).toFixed(stepDecimals)
        return {
            ...effectiveOrderBook,
            asks: effectiveOrderBook.asks?.map(([price, amount, ...rest]) => [
                fmt(price),
                amount,
                ...rest,
            ]),
            bids: effectiveOrderBook.bids?.map(([price, amount, ...rest]) => [
                fmt(price),
                amount,
                ...rest,
            ]),
        }
    }, [effectiveOrderBook, stepDecimals])
    const calculations = useContractOrderCalculations({
        form,
        accountState,
        currentPrice,
        holdMarginRate,
    })

    const hasQuantity = !!form.quantity && Number(form.quantity) > 0
    const isInsufficientBalance =
        hasQuantity && calculations.requiredMargin > (accountState?.availableBalance || 0)

    const handleButtonPress = (dialogRef) => {
        if (!isLoggedIn) {
            requireLogin(() => {})
            return
        }
        // 如果输入框中没有数量，聚焦到数量输入框
        if (!hasQuantity) {
            quantityInputRef.current?.focus()
            return
        }
        // 余额不足
        if (isInsufficientBalance) return
        dialogRef.current?.open()
    }

    // 交易概要
    const submitSummary = useMemo(
        () => ({
            orderType: form.orderType,
            displaySymbol,
            marginModeLabel,
            leverageLabel: `${form.leverage || 1}X`,
            priceText: form.price || currentPrice || '--',
            quantityLabel:
                form.quantityUnit === 'USDT'
                    ? t('swaptrade_input_placeholder_label_total')
                    : t('swaptrade_input_placeholder_label_amount'),
            quantityText:
                form.quantity && form.quantityUnit ? `${form.quantity} ${form.quantityUnit}` : '--',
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
        }),
        [calculations.marginDisplayText, currentPrice, displaySymbol, form, marginModeLabel, t],
    )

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

            if (calculations.requiredMargin > (accountState?.availableBalance || 0)) {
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
                const res = await createStockContractOrder(params)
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
                        onChangeText={form.handleQuantityChange}
                        onUnitChange={form.handleQuantityUnitChange}
                    />

                    <TradeAmountSlider
                        ref={sliderRef}
                        onStageChange={form.handleSliderStageChange}
                        onPercentChange={form.handleSliderPercentChange}
                    />

                    <View style={styles.infoWrap}>
                        <TradeBalanceRow
                            label={t('account_asset_available')}
                            value={accountState?.availableBalanceText || '0.00 USDT'}
                            showDeposit
                            onDepositPress={handleDepositPress}
                        />
                    </View>

                    <ContractTakeProfitStopLossSection
                        enabled={form.tpSlEnabled}
                        onEnabledChange={form.handleTpSlEnabledChange}
                        takeProfitPrice={form.takeProfitPrice}
                        stopLossPrice={form.stopLossPrice}
                        onTakeProfitChange={form.handleTakeProfitPriceChange}
                        onStopLossChange={form.handleStopLossPriceChange}
                    />
                    {/* 强平价格  最大  保证金 */}
                    <View style={styles.tradeInfoRow}>
                        <TradeInfoRow
                            label={t('stonks_liquidation_price')}
                            value={calculations.liquidationPrices.longPrice}
                        />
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
                    {/* 下单按钮 */}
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
                        disabled={isInsufficientBalance}
                        onPress={() => handleButtonPress(longDialogRef)}
                    />

                    <View style={styles.tradeInfoRow}>
                        <TradeInfoRow
                            label={t('stonks_liquidation_price')}
                            value={calculations.liquidationPrices.shortPrice}
                        />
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
                        disabled={isInsufficientBalance}
                        onPress={() => handleButtonPress(shortDialogRef)}
                    />
                </View>

                <View style={styles.orderBookColumn}>
                    <ContractOrderBook
                        height={tradeColumnHeight}
                        {...displayOrderBook}
                        amountSymbolUnit={quantityUnit ?? 'USDT'}
                        priceScaleLabel={orderBookPriceScaleLabel}
                        priceScaleEnabled={orderBookPriceScaleEnabled}
                        priceScaleArrowAnimatedStyle={orderBookArrowAnimatedStyle}
                        onPriceScalePress={
                            orderBookPriceScaleEnabled
                                ? () => {
                                      openOrderBookArrow()
                                      orderBookStepSheetRef.current?.open()
                                  }
                                : undefined
                        }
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
            <ContractOrderBookStepSheet
                ref={orderBookStepSheetRef}
                steps={orderBookSteps}
                selectedStep={orderBookPriceStep}
                onSelect={setOrderBookPriceStep}
                onOpenChange={syncOrderBookArrow}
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
        // backgroundColor: 'red',
        paddingTop: scaleUp(12),
    },
    columns: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: scaleUp(14),
    },
    tradeColumn: {
        // flex: 1.65,
        width: '60%',
    },
    orderBookColumn: {
        // flex: 1,
        width: '40%',
        flexShrink: 1,
    },
    placeholderCard: {
        minHeight: scaleUp(40),
        borderRadius: scaleUp(8),
        justifyContent: 'center',
        paddingHorizontal: scaleUp(14),
        marginTop: scaleUp(12),
    },
    placeholderText: {
        fontSize: scaleUpFont(14),
        fontWeight: '500',
    },
    infoWrap: {
        marginTop: scaleUp(4),
    },
    tradeInfoRow: {
        marginTop: scaleUp(12),
    },
    InputStyle: {
        height: scaleUp(40),
        borderRadius: scaleUp(8),
        paddingHorizontal: scaleUp(12),
        marginTop: scaleUp(29),
    },
})
