import React, { useCallback, useMemo, useState } from 'react'
import { useSelector } from 'react-redux'

import TradePageShell from '@/features/trade/shared/components/TradePageShell'
import TradeModeTabs from '@/features/trade/shared/components/TradeModeTabs'
import { useTradeModeRoute } from '@/features/trade/shared/hooks/useTradeModeRoute'
import { useTradePageSymbol } from '@/features/trade/shared/hooks/useTradePageSymbol'
import { useTradeRealtimeMarket } from '@/features/trade/shared/hooks/useTradeRealtimeMarket'
import navigation from '@/navigation/navigation'

import SpotTradeView from '@/features/trade/spot'
import RwaContractView from '@/features/trade/rwa-contract'
import CryptoContractView from '@/features/trade/crypto-contract'

export default function TradePage({ route }) {
    const { mode: initialMode, symbol: initialSymbol } = useTradeModeRoute(route)
    const [activeMode, setActiveMode] = useState(initialMode)
    const contractPositions = useSelector(
        (state) => state.tradeContract.accountState.positions || [],
    )
    const { symbol } = useTradePageSymbol({
        mode: activeMode,
        initialSymbol,
    })
    const handleContractSymbolSelect = useCallback((nextSymbol) => {
        if (!nextSymbol) return
        navigation.navigate('ContractDetails', { symbol: nextSymbol })
    }, [])
    // 用字符串做内容比较：contractPositions 每次轮询都是新引用，但 symbol 列表不变时
    // marklistKey 是同一个字符串，marklist 引用保持稳定，避免 WebSocket 重新订阅
    const marklistKey =
        activeMode === 'spot'
            ? ''
            : Array.from(
                  new Set(contractPositions.map((item) => item?.symbol).filter(Boolean)),
              ).join(',')
    const marklist = useMemo(() => (marklistKey ? marklistKey.split(',') : []), [marklistKey])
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
                    onSymbolSelect={handleContractSymbolSelect}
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
                    onSymbolSelect={handleContractSymbolSelect}
                />
            )
        }

        return (
            <SpotTradeView
                symbol={symbol}
                market={market}
                onSymbolSelect={handleContractSymbolSelect}
            />
        )
    }, [activeMode, handleContractSymbolSelect, market, markPricesMap, orderBook, symbol])

    return (
        <TradePageShell
            modeTabs={<TradeModeTabs activeMode={activeMode} onChange={setActiveMode} />}
            content={content}
        />
    )
}
