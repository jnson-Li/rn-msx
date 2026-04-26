import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useSelector } from 'react-redux'

import AppText from '@/components/AppText'
import TradeContractConfigBar from '@/features/trade/contract/components/TradeContractConfigBar'
import ContractOrderPanel from '@/features/trade/shared/components/ContractOrderPanel'
import { useContractPageBootstrap } from '@/features/trade/shared/hooks/useContractPageBootstrap'
import TradePerpetualBadge from '@/features/trade/shared/components/TradePerpetualBadge'
import TradeSymbolHeader from '@/features/trade/shared/components/TradeSymbolHeader'
import { useContractMarketMock } from '@/features/trade/shared/hooks/useContractMarketMock'

export default function CryptoContractView({ symbol, market, orderBook }) {
    const theme = useSelector((state) => state.user.theme)
    const currentContract = useSelector((state) => state.contract.currentContract)
    const mockMarket = useContractMarketMock(symbol)
    useContractPageBootstrap(symbol)
    const displayMarket = {
        ...mockMarket,
        latestPrice: market?.latestPrice ?? mockMarket.latestPrice,
        change: market?.change ?? mockMarket.change,
        changePercent: market?.changePercent ?? mockMarket.changePercent,
        orderBook: orderBook || mockMarket.orderBook,
    }

    return (
        <View style={styles.container}>
            <TradeSymbolHeader
                displaySymbol={symbol}
                price={displayMarket.latestPrice}
                change={displayMarket.change}
                changePercent={displayMarket.changePercent}
                theme={theme}
                badge={<TradePerpetualBadge />}
            />

            <View style={styles.configBarWrap}>
                {/* 币币合约 contractType 固定传3 */}
                <TradeContractConfigBar symbol={symbol} contractType={3} />
            </View>

            <ContractOrderPanel
                bestPrice={displayMarket.latestPrice}
                orderBook={displayMarket.orderBook}
                quantityUnit={symbol}
            />

            <View style={styles.placeholder}>
                <AppText className="text-[--color-text-subtle]" style={styles.desc}>
                    当前品种: {symbol}
                </AppText>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    placeholder: {
        paddingHorizontal: 16,
        paddingTop: 12,
    },
    configBarWrap: {
        paddingHorizontal: 16,
        paddingTop: 8,
    },
    desc: {
        fontSize: 14,
        lineHeight: 20,
    },
})
