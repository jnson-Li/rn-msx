import React, { useCallback, useMemo, useRef, memo } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'

import TradeContractConfigBar from '@/features/trade/contract/components/TradeContractConfigBar'
import { useContractAccountState } from '@/features/trade/contract/hooks/useContractAccountState'
import ContractOrderPanel from '@/features/trade/contract/components/ContractOrderPanel'
import ContractPortfolioSection from '@/features/trade/contract/components/ContractPortfolioSection'
import { useContractPortfolioRealtime } from '@/features/trade/contract/hooks/useContractPortfolioRealtime'
import { useContractPortfolioState } from '@/features/trade/contract/hooks/useContractPortfolioState'
import { getContractQuantityUnit } from '@/features/trade/contract/utils/quantityUnit'
import { useContractSymbolConfig } from '@/features/trade/contract/hooks/useContractSymbolConfig'
import { useContractPageBootstrap } from '@/features/trade/shared/hooks/useContractPageBootstrap'
import { useContractOrderForm } from '@/features/trade/shared/hooks/useContractOrderForm'
import TradePerpetualBadge from '@/features/trade/shared/components/TradePerpetualBadge'
import TradeSymbolHeader from '@/features/trade/shared/components/TradeSymbolHeader'
import { useContractMarketMock } from '@/features/trade/shared/hooks/useContractMarketMock'
import { useSymbolFavorite } from '@/features/trade/shared/hooks/useSymbolFavorite'
import { useTradeRealtime } from '@/features/trade/shared/context/TradeRealtimeContext'
import navigation from '@/navigation/navigation'
import ContractDialog, {
    CONTRACT_DIALOG_INITIAL_TAB,
} from '@/views/contract/components/ContractDialog'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

function CryptoContractView({ symbol, onSymbolSelect }) {
    const { market, orderBook, markPricesMap } = useTradeRealtime()
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const currentContract = useSelector((state) => state.tradeContract.currentDetail)
    const quantityUnit = getContractQuantityUnit('cryptoContract', symbol)
    const { isFavorite, onFavoritePress } = useSymbolFavorite({ symbol, type: 3 })
    const contractDialogRef = useRef(null)
    // const mockMarket = useContractMarketMock(symbol)
    const { config, patchConfig } = useContractSymbolConfig({
        symbol,
        contractType: 3,
    })
    const accountState = useContractAccountState({
        symbol,
        contractType: 3,
    })
    const portfolio = useContractPortfolioState()
    const portfolioRealtime = useContractPortfolioRealtime({
        positions: accountState.positions,
        markPricesMap,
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

    const badge = useMemo(() => <TradePerpetualBadge />, [])

    const handleChartPress = useCallback(() => {
        navigation.navigate('ContractDetails', { symbol })
    }, [symbol])

    const handleSymbolPress = useCallback(() => {
        contractDialogRef.current?.present()
    }, [])

    const portfolioProps = useMemo(
        () => ({
            ...portfolio,
            positions: accountState.positions,
            displayPositions: portfolioRealtime.displayPositions,
            onPositionRefresh: accountState.refresh,
        }),
        [
            portfolio,
            accountState.positions,
            accountState.refresh,
            portfolioRealtime.displayPositions,
        ],
    )

    return (
        <View style={styles.container}>
            <TradeSymbolHeader
                displaySymbol={symbol}
                price={displayMarket.latestPrice}
                change={displayMarket.change}
                changePercent={displayMarket.changePercent}
                theme={theme}
                badge={badge}
                isFavorite={isFavorite}
                onFavoritePress={onFavoritePress}
                onChartPress={handleChartPress}
                onSymbolPress={handleSymbolPress}
            />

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

            <ContractPortfolioSection
                portfolio={portfolioProps}
                quantityUnit={quantityUnit}
                displaySymbol={symbol}
                availableBalance={accountState.availableBalance}
            />

            <ContractDialog
                ref={contractDialogRef}
                initialActiveTab={CONTRACT_DIALOG_INITIAL_TAB.CRYPTO_FUTURES}
                onSelect={(nextSymbol) => {
                    if (!nextSymbol || nextSymbol === symbol) return
                    onSymbolSelect?.(nextSymbol)
                }}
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
