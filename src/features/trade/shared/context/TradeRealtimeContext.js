import React, { createContext, useContext } from 'react'
import { useTradeRealtimeMarket } from '@/features/trade/shared/hooks/useTradeRealtimeMarket'

const TradeRealtimeContext = createContext(null)

export function TradeRealtimeProvider({ mode, symbol, marklist, children }) {
    const { market, orderBook, markPricesMap, setOrderBookStepFilter } = useTradeRealtimeMarket({ mode, symbol, marklist })

    return (
        <TradeRealtimeContext.Provider value={{ market, orderBook, markPricesMap, setOrderBookStepFilter }}>
            {children}
        </TradeRealtimeContext.Provider>
    )
}

export function useTradeRealtime() {
    return useContext(TradeRealtimeContext)
}
