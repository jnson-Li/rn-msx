import React, { createContext, useContext, useMemo, useState } from 'react'
import { useTradeRealtimeMarket } from '@/features/trade/shared/hooks/useTradeRealtimeMarket'

const TradeRealtimeContext = createContext(null)

export function TradeRealtimeProvider({ mode, symbol, marklist, children }) {
    const { market, orderBook, markPricesMap, setOrderBookStepFilter } = useTradeRealtimeMarket({
        mode,
        symbol,
        marklist,
    })
    const [contractOrderQuantityUnit, setContractOrderQuantityUnit] = useState('USDT')

    const value = useMemo(
        () => ({
            market,
            orderBook,
            markPricesMap,
            setOrderBookStepFilter,
            contractOrderQuantityUnit,
            setContractOrderQuantityUnit,
        }),
        [market, orderBook, markPricesMap, setOrderBookStepFilter, contractOrderQuantityUnit],
    )

    return <TradeRealtimeContext.Provider value={value}>{children}</TradeRealtimeContext.Provider>
}

export function useTradeRealtime() {
    return useContext(TradeRealtimeContext)
}
