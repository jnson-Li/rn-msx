import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useSelector } from 'react-redux'

import AppText from '@/components/AppText'
import ContractOrderPanel from '@/features/trade/shared/components/ContractOrderPanel'
import TradePerpetualBadge from '@/features/trade/shared/components/TradePerpetualBadge'
import TradeSymbolHeader from '@/features/trade/shared/components/TradeSymbolHeader'
import { useContractMarketMock } from '@/features/trade/shared/hooks/useContractMarketMock'

export default function RwaContractView({ symbol }) {
    const theme = useSelector((state) => state.user.theme)
    const displaySymbol = symbol ? `${symbol}USDT` : undefined
    const market = useContractMarketMock(displaySymbol)

    return (
        <View style={styles.container}>
            <TradeSymbolHeader
                displaySymbol={displaySymbol}
                price={market.latestPrice}
                change={market.change}
                changePercent={market.changePercent}
                theme={theme}
                badge={<TradePerpetualBadge />}
            />

            <ContractOrderPanel
                bestPrice={market.latestPrice}
                orderBook={market.orderBook}
                quantityUnit={displaySymbol}
            />

            <View style={styles.placeholder}>
                <AppText className="text-[--color-text-subtle]" style={styles.desc}>
                    当前品种: {displaySymbol}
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
    desc: {
        fontSize: 14,
        lineHeight: 20,
    },
})
