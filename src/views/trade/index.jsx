import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useSelector } from 'react-redux'

import { shouldHideRwaMarketCategoriesForRegion } from '@/constants/market'
import TradePageShell from '@/features/trade/shared/components/TradePageShell'
import TradePageSymbolHeader from '@/features/trade/shared/components/TradePageSymbolHeader'
import TradeModeTabs from '@/features/trade/shared/components/TradeModeTabs'
import { TRADE_MODES } from '@/features/trade/shared/constants/tradeModes'
import { useTradeModeRoute } from '@/features/trade/shared/hooks/useTradeModeRoute'
import { useTradePageSymbol } from '@/features/trade/shared/hooks/useTradePageSymbol'
import { TradeRealtimeProvider } from '@/features/trade/shared/context/TradeRealtimeContext'

import SharedContractPortfolioBottom from '@/features/trade/contract/components/SharedContractPortfolioBottom'
import SpotTradeView from '@/features/trade/spot'
import RwaContractView from '@/features/trade/rwa-contract'
import CryptoContractView from '@/features/trade/crypto-contract'

export default function TradePage({ route }) {
    const { mode: initialMode, symbol: initialSymbol } = useTradeModeRoute(route)
    const [activeMode, setActiveMode] = useState(initialMode)
    const [spotDetail, setSpotDetail] = useState(null)
    const regionCountryCode = useSelector((state) => state.appFlags.regionCountryCode)
    const contractPositions = useSelector(
        (state) => state.tradeContract.accountState.positions || [],
    )
    const hideRwaForRegion = shouldHideRwaMarketCategoriesForRegion(regionCountryCode)
    const visibleModes = useMemo(
        () =>
            hideRwaForRegion
                ? TRADE_MODES.filter((item) => item.key !== 'spot' && item.key !== 'rwaContract')
                : TRADE_MODES,
        [hideRwaForRegion],
    )
    const { symbol, setSymbolForMode } = useTradePageSymbol({
        mode: activeMode,
        initialSymbol,
    })

    useEffect(() => {
        // ContractPage 挂在 BottomTabs 下，切回这个 tab 时页面通常不会重新挂载。
        // 因此 route.params 里的 mode/symbol 变了，本地 activeMode 和 symbolsByMode
        // 不会像首次进入那样自动用新值初始化，需要在这里显式同步一次。
        if (!initialMode || !initialSymbol) return
        setActiveMode((prev) => (prev === initialMode ? prev : initialMode))
        setSymbolForMode(initialMode, initialSymbol)
    }, [initialMode, initialSymbol, setSymbolForMode])

    useEffect(() => {
        if (!hideRwaForRegion) return
        if (activeMode !== 'spot' && activeMode !== 'rwaContract') return
        setActiveMode('cryptoContract')
    }, [activeMode, hideRwaForRegion])

    const handleContractSymbolSelect = useCallback(
        (nextSymbol, selection) => {
            if (!nextSymbol) return
            const nextMode = selection?.selectionMode || activeMode

            setSymbolForMode(nextMode, nextSymbol)

            if (nextMode !== activeMode) {
                setActiveMode(nextMode)
            }
        },
        [activeMode, setSymbolForMode],
    )
    // 用字符串做内容比较：contractPositions 每次轮询都是新引用，但 symbol 列表不变时
    // marklistKey 是同一个字符串，marklist 引用保持稳定，避免 WebSocket 重新订阅
    const marklistKey =
        activeMode === 'spot'
            ? ''
            : Array.from(
                  new Set(contractPositions.map((item) => item?.symbol).filter(Boolean)),
              ).join(',')
    const marklist = useMemo(() => (marklistKey ? marklistKey.split(',') : []), [marklistKey])

    useEffect(() => {
        if (activeMode !== 'spot') {
            setSpotDetail(null)
        }
    }, [activeMode, symbol])

    // content 只在模式或品种切换时重建，不再依赖高频的 market / orderBook
    const content = useMemo(() => {
        if (activeMode === 'rwaContract') {
            return <RwaContractView symbol={symbol} />
        }

        if (activeMode === 'cryptoContract') {
            return <CryptoContractView symbol={symbol} />
        }

        return <SpotTradeView symbol={symbol} onSpotDetailSync={setSpotDetail} />
    }, [activeMode, symbol])

    const contractBottom =
        activeMode === 'rwaContract' || activeMode === 'cryptoContract' ? (
            <SharedContractPortfolioBottom mode={activeMode} symbol={symbol} />
        ) : null

    return (
        <TradeRealtimeProvider mode={activeMode} symbol={symbol} marklist={marklist}>
            <TradePageShell
                modeTabs={
                    <TradeModeTabs
                        activeMode={activeMode}
                        onChange={setActiveMode}
                        modes={visibleModes}
                    />
                }
                symbolHeader={
                    <TradePageSymbolHeader
                        activeMode={activeMode}
                        symbol={symbol}
                        spotDetail={spotDetail}
                        onContractSymbolSelect={handleContractSymbolSelect}
                    />
                }
                content={content}
                bottomArea={contractBottom}
            />
        </TradeRealtimeProvider>
    )
}
