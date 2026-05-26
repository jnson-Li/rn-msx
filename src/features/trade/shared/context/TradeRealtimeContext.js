import React, { createContext, useContext, useMemo, useState } from 'react'
import { useTradeRealtimeMarket } from '@/features/trade/shared/hooks/useTradeRealtimeMarket'

const TradeRealtimeContext = createContext(null)
const TradeMarketContext = createContext(null)
const TradeMarkPricesContext = createContext(null)
const TradeOrderBookContext = createContext(null)
const TradeQuantityUnitContext = createContext(null)

export function TradeRealtimeProvider({
    mode,
    symbol,
    marklist,
    enabled = true,
    children,
}) {
    const { market, orderBook, markPricesMap, setOrderBookStepFilter } = useTradeRealtimeMarket({
        mode,
        symbol,
        marklist,
        enabled,
    })
    const [contractOrderQuantityUnit, setContractOrderQuantityUnit] = useState('USDT')

    const marketValue = useMemo(
        () => ({
            market,
        }),
        [market],
    )
    const markPricesValue = useMemo(
        () => ({
            markPricesMap,
        }),
        [markPricesMap],
    )
    const orderBookValue = useMemo(
        () => ({
            orderBook,
            setOrderBookStepFilter,
        }),
        [orderBook, setOrderBookStepFilter],
    )
    const quantityUnitValue = useMemo(
        () => ({
            contractOrderQuantityUnit,
            setContractOrderQuantityUnit,
        }),
        [contractOrderQuantityUnit],
    )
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

    return (
        <TradeMarketContext.Provider value={marketValue}>
            <TradeMarkPricesContext.Provider value={markPricesValue}>
                <TradeOrderBookContext.Provider value={orderBookValue}>
                    <TradeQuantityUnitContext.Provider value={quantityUnitValue}>
                        <TradeRealtimeContext.Provider value={value}>
                            {children}
                        </TradeRealtimeContext.Provider>
                    </TradeQuantityUnitContext.Provider>
                </TradeOrderBookContext.Provider>
            </TradeMarkPricesContext.Provider>
        </TradeMarketContext.Provider>
    )
}

export function useTradeRealtime() {
    return useContext(TradeRealtimeContext)
}

export function useTradeMarketRealtime() {
    return useContext(TradeMarketContext)
}

export function useTradeMarkPricesRealtime() {
    return useContext(TradeMarkPricesContext)
}

export function useTradeOrderBookRealtime() {
    return useContext(TradeOrderBookContext)
}

export function useTradeContractQuantityUnit() {
    return useContext(TradeQuantityUnitContext)
}
