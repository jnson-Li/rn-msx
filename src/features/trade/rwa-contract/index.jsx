import React, { memo } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'

import OpeningCountdownPanel from '@/components/OpeningCountdownPanel'
import ContractOrderPanel from '@/features/trade/contract/components/ContractOrderPanel'
import { getContractQuantityUnit } from '@/features/trade/contract/utils/quantityUnit'
import { useContractSymbolConfig } from '@/features/trade/contract/hooks/useContractSymbolConfig'
import { useContractPageBootstrap } from '@/features/trade/shared/hooks/useContractPageBootstrap'
import { useContractBestPrice } from '@/features/trade/shared/hooks/useContractBestPrice'
import { useContractOrderForm } from '@/features/trade/shared/hooks/useContractOrderForm'
import {
    useTradeContractQuantityUnit,
    useTradeMarketRealtime,
} from '@/features/trade/shared/context/TradeRealtimeContext'
import { mergeOpeningSeed } from '@/features/opening-countdown'
import { proportionalVerticalScale } from '@/utils/size-matters'

function RwaContractView({ symbol, accountState, openingSeed, onOpeningContentVisibleChange }) {
    const { market } = useTradeMarketRealtime()
    const { contractOrderQuantityUnit = 'USDT' } = useTradeContractQuantityUnit()
    const { t } = useTranslation()
    const currentContract = useSelector((state) => state.tradeContract.currentDetail)
    const openingSource = mergeOpeningSeed(
        currentContract?.symbol === symbol ? currentContract : { symbol },
        openingSeed,
    )
    const displaySymbol = symbol ? `${symbol}USDT` : undefined
    const quantityUnit = getContractQuantityUnit('rwaContract', symbol)
    const { config } = useContractSymbolConfig({
        symbol,
        contractType: 1,
    })
    useContractPageBootstrap(symbol)

    const { bestPrice, isFromMarket: bestPriceIsFromMarket } = useContractBestPrice(symbol, {
        market,
        contractDetail: currentContract,
    })
    const displayMarket = {
        latestPrice: bestPrice || null,
        change: market?.change || null,
        changePercent: market?.changePercent || null,
    }
    const form = useContractOrderForm({
        symbol,
        bestPrice,
        bestPriceIsFromMarket,
        initialMarginMode: config?.marginMode ?? 1,
        initialLeverage: config?.leverage ?? 1,
        initialQuantityUnit: contractOrderQuantityUnit,
    })

    return (
        <View style={styles.container}>
            <OpeningCountdownPanel
                mode="rwaContract"
                source={openingSource}
                openTime={openingSource?.open_time ?? openingSource?.openTime}
                openStatus={openingSource?.open_status ?? openingSource?.openStatus}
                ticker={market}
                tickerPrice={market?.latestPrice ?? bestPrice}
                symbol={symbol}
                icons={currentContract?.icons ?? currentContract?.logo}
                product={currentContract?.product ?? 2}
                style={styles.countdownPanel}
                onContentVisibleChange={onOpeningContentVisibleChange}
            >
                <ContractOrderPanel
                    quantityUnit={quantityUnit}
                    form={form}
                    accountState={accountState}
                    currentPrice={displayMarket.latestPrice}
                    holdMarginRate={currentContract?.holdMarginRate}
                    displaySymbol={displaySymbol}
                    marginModeLabel={
                        form.marginMode === 1
                            ? t('trade_charts_subtitle_riskreward_crossposition')
                            : t('trade_charts_subtitle_riskreward_isoposition')
                    }
                    symbol={symbol}
                    contractType={1}
                    pricePrecision={Number(currentContract?.pricePrecision ?? 2)}
                    volPrecision={Number(currentContract?.volPrecision ?? 3)}
                />
            </OpeningCountdownPanel>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    countdownPanel: {
        minHeight: proportionalVerticalScale(280),
        paddingVertical: proportionalVerticalScale(40),
    },
})

export default memo(RwaContractView)
