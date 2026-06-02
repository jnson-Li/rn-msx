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
import { useContractBestPrice } from '@/features/trade/shared/hooks/useContractBestPrice'
import { useContractOrderForm } from '@/features/trade/shared/hooks/useContractOrderForm'
import { useContractMarketMock } from '@/features/trade/shared/hooks/useContractMarketMock'
import {
    useTradeContractQuantityUnit,
    useTradeMarketRealtime,
} from '@/features/trade/shared/context/TradeRealtimeContext'
import { proportionalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)

function RwaContractView({ symbol }) {
    const { market } = useTradeMarketRealtime()
    const { contractOrderQuantityUnit = 'USDT' } = useTradeContractQuantityUnit()
    const { t } = useTranslation()
    const currentContract = useSelector((state) => state.tradeContract.currentDetail)
    const displaySymbol = symbol ? `${symbol}USDT` : undefined
    const quantityUnit = getContractQuantityUnit('rwaContract', symbol)
    // const mockMarket = useContractMarketMock(displaySymbol)
    const { config, patchConfig } = useContractSymbolConfig({
        symbol,
        contractType: 1,
    })
    const accountState = useContractAccountState({
        symbol,
        contractType: 1,
    })
    useContractPageBootstrap(symbol)

    const { bestPrice, isFromMarket: bestPriceIsFromMarket } = useContractBestPrice(symbol, {
        market,
        contractDetail: currentContract,
    })
    const displayMarket = {
        // ...mockMarket,
        latestPrice: bestPrice || null,
        change: market?.change || null, //?? mockMarket.change,
        changePercent: market?.changePercent || null, //?? mockMarket.changePercent,
    }
    const form = useContractOrderForm({
        symbol,
        bestPrice,
        bestPriceIsFromMarket,
        initialMarginMode: config?.marginMode ?? 1,
        initialLeverage: config?.leverage ?? 1,
        // 让下单表单首帧就使用共享单位，和持仓区保持同一个切换结果。
        initialQuantityUnit: contractOrderQuantityUnit,
    })

    return (
        <View style={styles.container}>
            <View style={styles.configBarWrap}>
                <TradeContractConfigBar
                    symbol={symbol}
                    contractType={1}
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
        // paddingTop: scaleUp(12),
    },
})

export default memo(RwaContractView)
