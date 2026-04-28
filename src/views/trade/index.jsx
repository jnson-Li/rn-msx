import React, { useMemo, useState } from 'react'
import { useSelector } from 'react-redux'

import TradePageShell from '@/features/trade/shared/components/TradePageShell'
import TradeModeTabs from '@/features/trade/shared/components/TradeModeTabs'
import { useTradeModeRoute } from '@/features/trade/shared/hooks/useTradeModeRoute'
import { useTradePageSymbol } from '@/features/trade/shared/hooks/useTradePageSymbol'
import { useTradeRealtimeMarket } from '@/features/trade/shared/hooks/useTradeRealtimeMarket'

import SpotTradeView from '@/features/trade/spot'
import RwaContractView from '@/features/trade/rwa-contract'
import CryptoContractView from '@/features/trade/crypto-contract'

export default function TradePage({ route }) {
    const { mode: initialMode, symbol: initialSymbol } = useTradeModeRoute(route)
    const [activeMode, setActiveMode] = useState(initialMode)
    const contractPositions = useSelector((state) => state.tradeContract.accountState.positions || [])
    const { symbol } = useTradePageSymbol({
        mode: activeMode,
        initialSymbol,
    })
    const marklist = useMemo(
        () =>
            activeMode === 'spot'
                ? []
                : Array.from(new Set(contractPositions.map((item) => item?.symbol).filter(Boolean))),
        [activeMode, contractPositions],
    )
    const { market, orderBook, markPricesMap } = useTradeRealtimeMarket({
        mode: activeMode,
        symbol,
        marklist,
    })

    const content = useMemo(() => {
        if (activeMode === 'rwaContract') {
            return (
                <RwaContractView
                    symbol={symbol}
                    market={market}
                    orderBook={orderBook}
                    markPricesMap={markPricesMap}
                />
            )
        }

        if (activeMode === 'cryptoContract') {
            return (
                <CryptoContractView
                    symbol={symbol}
                    market={market}
                    orderBook={orderBook}
                    markPricesMap={markPricesMap}
                />
            )
        }

        return <SpotTradeView symbol={symbol} market={market} />
    }, [activeMode, market, markPricesMap, orderBook, symbol])

    return (
        <TradePageShell
            modeTabs={<TradeModeTabs activeMode={activeMode} onChange={setActiveMode} />}
            content={content}
        />
    )
}
