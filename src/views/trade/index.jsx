import React, { useMemo, useState } from 'react'

import TradePageShell from '@/features/trade/shared/components/TradePageShell'
import TradeModeTabs from '@/features/trade/shared/components/TradeModeTabs'
import { useTradeModeRoute } from '@/features/trade/shared/hooks/useTradeModeRoute'
import { useTradePageSymbol } from '@/features/trade/shared/hooks/useTradePageSymbol'

import SpotTradeView from '@/features/trade/spot'
import RwaContractView from '@/features/trade/rwa-contract'
import CryptoContractView from '@/features/trade/crypto-contract'

export default function TradePage({ route }) {
    const { mode: initialMode, symbol: initialSymbol } = useTradeModeRoute(route)
    const [activeMode, setActiveMode] = useState(initialMode)
    const { symbol } = useTradePageSymbol({
        mode: activeMode,
        initialSymbol,
    })

    const content = useMemo(() => {
        if (activeMode === 'rwaContract') {
            return <RwaContractView symbol={symbol} />
        }
        // 目前先不做币币合约
        // if (activeMode === 'cryptoContract') {
        //     return <CryptoContractView symbol={symbol} />
        // }

        return <SpotTradeView symbol={symbol} />
    }, [activeMode, symbol])

    return (
        <TradePageShell
            modeTabs={<TradeModeTabs activeMode={activeMode} onChange={setActiveMode} />}
            content={content}
        />
    )
}
