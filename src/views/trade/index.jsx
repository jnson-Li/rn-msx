import React, { useCallback, useMemo, useState } from 'react'
import { useSelector } from 'react-redux'

import TradePageShell from '@/features/trade/shared/components/TradePageShell'
import TradeModeTabs from '@/features/trade/shared/components/TradeModeTabs'
import { useTradeModeRoute } from '@/features/trade/shared/hooks/useTradeModeRoute'
import { useTradePageSymbol } from '@/features/trade/shared/hooks/useTradePageSymbol'
import { TradeRealtimeProvider } from '@/features/trade/shared/context/TradeRealtimeContext'
import navigation from '@/navigation/navigation'

import SharedContractPortfolioBottom from '@/features/trade/contract/components/SharedContractPortfolioBottom'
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

    // content 只在模式或品种切换时重建，不再依赖高频的 market / orderBook
    const content = useMemo(() => {
        if (activeMode === 'rwaContract') {
            return (
                <RwaContractView
                    symbol={symbol}
                    onSymbolSelect={handleContractSymbolSelect}
                />
            )
        }

        if (activeMode === 'cryptoContract') {
            return (
                <CryptoContractView
                    symbol={symbol}
                    onSymbolSelect={handleContractSymbolSelect}
                />
            )
        }

        return (
            <SpotTradeView
                symbol={symbol}
                onSymbolSelect={handleContractSymbolSelect}
            />
        )
    }, [activeMode, handleContractSymbolSelect, symbol])

    const contractBottom =
        activeMode === 'rwaContract' || activeMode === 'cryptoContract' ? (
            <SharedContractPortfolioBottom mode={activeMode} symbol={symbol} />
        ) : null

    return (
        <TradeRealtimeProvider mode={activeMode} symbol={symbol} marklist={marklist}>
            <TradePageShell
                modeTabs={<TradeModeTabs activeMode={activeMode} onChange={setActiveMode} />}
                content={content}
                bottomArea={contractBottom}
            />
        </TradeRealtimeProvider>
    )
}
