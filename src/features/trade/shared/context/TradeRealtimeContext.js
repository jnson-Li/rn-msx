import React, { createContext, useContext, useMemo, useState } from 'react'
import { useTradeRealtimeMarket } from '@/features/trade/shared/hooks/useTradeRealtimeMarket'
import { getContractQuantityUnit } from '@/features/trade/contract/utils/quantityUnit'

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
    const resolvedContractOrderQuantityUnit = useMemo(() => {
        // 共享状态只保存“是否为 USDT 模式”，币种模式下始终按当前页面重新映射实际单位，
        // 避免跨合约/跨交易对后残留上一个页面的币种。
        if (contractOrderQuantityUnit === 'USDT') return 'USDT'
        return getContractQuantityUnit(mode, symbol) || 'USDT'
    }, [contractOrderQuantityUnit, mode, symbol])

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
            contractOrderQuantityUnit: resolvedContractOrderQuantityUnit,
            setContractOrderQuantityUnit,
        }),
        [resolvedContractOrderQuantityUnit],
    )
    const value = useMemo(
        () => ({
            market,
            orderBook,
            markPricesMap,
            setOrderBookStepFilter,
            contractOrderQuantityUnit: resolvedContractOrderQuantityUnit,
            setContractOrderQuantityUnit,
        }),
        [
            market,
            orderBook,
            markPricesMap,
            resolvedContractOrderQuantityUnit,
            setOrderBookStepFilter,
        ],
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
