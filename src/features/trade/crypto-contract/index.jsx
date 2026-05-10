import React, { memo } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'

import TradeContractConfigBar from '@/features/trade/contract/components/TradeContractConfigBar'
import { useContractAccountState } from '@/features/trade/contract/hooks/useContractAccountState'
import ContractOrderPanel from '@/features/trade/contract/components/ContractOrderPanel'
import { getContractQuantityUnit } from '@/features/trade/contract/utils/quantityUnit'
import { useContractSymbolConfig } from '@/features/trade/contract/hooks/useContractSymbolConfig'
import { useContractPageBootstrap } from '@/features/trade/shared/hooks/useContractPageBootstrap'
import { useContractOrderForm } from '@/features/trade/shared/hooks/useContractOrderForm'
import { useContractMarketMock } from '@/features/trade/shared/hooks/useContractMarketMock'
import { useTradeRealtime } from '@/features/trade/shared/context/TradeRealtimeContext'
import { proportionalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)

function CryptoContractView({ symbol }) {
    const { market, orderBook } = useTradeRealtime()
    const { t } = useTranslation()
    const currentContract = useSelector((state) => state.tradeContract.currentDetail)
    const quantityUnit = getContractQuantityUnit('cryptoContract', symbol)
    // const mockMarket = useContractMarketMock(symbol)
    const { config, patchConfig } = useContractSymbolConfig({
        symbol,
        contractType: 3,
    })
    const accountState = useContractAccountState({
        symbol,
        contractType: 3,
    })
    useContractPageBootstrap(symbol)

    const displayMarket = {
        // ...mockMarket,
        latestPrice: market?.latestPrice || null, // ?? mockMarket.latestPrice,
        change: market?.change || null, //?? mockMarket.change,
        changePercent: market?.changePercent || null, //?? mockMarket.changePercent,
        orderBook: orderBook, // || mockMarket.orderBook,
    }
    const form = useContractOrderForm({
        bestPrice: displayMarket.latestPrice || '26.15',
        initialMarginMode: config?.marginMode ?? 1,
        initialLeverage: config?.leverage ?? 1,
    })

    return (
        <View style={styles.container}>
            <View style={styles.configBarWrap}>
                <TradeContractConfigBar
                    symbol={symbol}
                    contractType={3}
                    leverTypes={config?.leverTypes}
                    marginMode={form.marginMode}
                    leverage={form.leverage}
                    onMarginModeConfirm={(nextMode) => {
                        form.setMarginMode(nextMode)
                        patchConfig({ marginMode: nextMode })
                    }}
                    onLeverageConfirm={(nextLeverage) => {
                        form.setLeverage(nextLeverage)
                        patchConfig({ leverage: String(nextLeverage) })
                    }}
                />
            </View>

            <ContractOrderPanel
                orderBook={displayMarket.orderBook}
                quantityUnit={quantityUnit}
                form={form}
                accountState={accountState}
                currentPrice={displayMarket.latestPrice}
                holdMarginRate={currentContract?.holdMarginRate}
                displaySymbol={symbol}
                marginModeLabel={
                    form.marginMode === 1
                        ? t('trade_charts_subtitle_riskreward_crossposition')
                        : t('trade_charts_subtitle_riskreward_isoposition')
                }
                symbol={symbol}
                contractType={3}
            />

        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    configBarWrap: {
        paddingHorizontal: scaleUp(16),
        paddingTop: scaleUp(8),
    },
})

export default memo(CryptoContractView)
