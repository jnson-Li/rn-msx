import React, { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import AppText from '@/components/AppText'
import TradeAmountSlider from '@/features/trade/shared/components/TradeAmountSlider'
import TradeBalanceRow from '@/features/trade/shared/components/TradeBalanceRow'
import TradeInfoRow from '@/features/trade/shared/components/TradeInfoRow'
import TradePriceInputRow from '@/features/trade/shared/components/TradePriceInputRow'
import TradeSubmitButton from '@/features/trade/shared/components/TradeSubmitButton'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'
import ContractOrderBook from '@/features/trade/contract/components/ContractOrderBook'
import ContractOrderTypeSelect from '@/features/trade/contract/components/ContractOrderTypeSelect'
import ContractQuantityInputRow from '@/features/trade/contract/components/ContractQuantityInputRow'
import { useContractOrderCalculations } from '@/features/trade/contract/hooks/useContractOrderCalculations'

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

export default function ContractOrderPanel({
    orderBook,
    quantityUnit,
    form,
    accountState,
    currentPrice,
    holdMarginRate,
}) {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const [tradeColumnHeight, setTradeColumnHeight] = useState(0)
    const calculations = useContractOrderCalculations({
        form,
        accountState,
        currentPrice,
        holdMarginRate,
    })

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
                            className="bg-[--color-background-primary50]"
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
                        onStageChange={form.handleSliderStageChange}
                        onPercentChange={form.handleSliderPercentChange}
                    />

                    <View style={styles.infoWrap}>
                        <TradeBalanceRow
                            label={t('account_asset_available')}
                            value={accountState?.availableBalanceText || '0.00 USDT'}
                            showDeposit
                        />
                    </View>

                    <TradeSubmitButton
                        title={t('stonks_buy_long')}
                        disabled
                        variant="buy"
                        theme={theme}
                    />
                    <View style={styles.tradeInfoRow}>
                        {calculations.shouldShowLiquidation ? (
                            <TradeInfoRow
                                label={t('stonks_liquidation_price')}
                                value={calculations.liquidationPrices.longPrice}
                            />
                        ) : null}
                        <TradeInfoRow
                            label={t('commonall_enterfield_btn_max')}
                            value={calculations.maxDisplayText}
                        />
                        <TradeInfoRow label={t('stonks_margin')} value={calculations.marginDisplayText} />
                    </View>

                    <TradeSubmitButton
                        title={t('stonks_sell_short')}
                        variant="sell"
                        theme={theme}
                    />
                    <View style={styles.tradeInfoRow}>
                        {calculations.shouldShowLiquidation ? (
                            <TradeInfoRow
                                label={t('stonks_liquidation_price')}
                                value={calculations.liquidationPrices.shortPrice}
                            />
                        ) : null}
                        <TradeInfoRow
                            label={t('commonall_enterfield_btn_max')}
                            value={calculations.maxDisplayText}
                        />
                        <TradeInfoRow label={t('stonks_margin')} value={calculations.marginDisplayText} />
                    </View>
                </View>

                <View style={styles.orderBookColumn}>
                    <ContractOrderBook height={tradeColumnHeight} {...orderBook} />
                </View>
            </View>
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
        gap: scaleUp(14),
    },
    tradeColumn: {
        flex: 1.65,
    },
    orderBookColumn: {
        flex: 1,
    },
    placeholderCard: {
        minHeight: scaleUp(44),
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
        marginTop: scaleUp(10),
    },
    tradeInfoRow: {
        marginTop: scaleUp(12),
    },
})
