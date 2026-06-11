import React, { createContext, useContext, useMemo, useState } from 'react'
import { useTradeRealtimeMarket } from '@/features/trade/shared/hooks/useTradeRealtimeMarket'
import {
    CONTRACT_QUANTITY_DISPLAY_MODES,
    getContractQuantityDisplayModeFromUnit,
    resolveContractQuantityDisplayUnit,
} from '@/features/trade/contract/utils/quantityUnit'

const TradeRealtimeContext = createContext(null)
const TradeMarketContext = createContext(null)
const TradeMarkPricesContext = createContext(null)
const TradeOrderBookContext = createContext(null)
const TradeQuantityUnitContext = createContext(null)

export function TradeRealtimeProvider({ mode, symbol, marklist, enabled = true, children }) {
    const { market, orderBook, markPricesMap, isConnected, setOrderBookStepFilter } =
        useTradeRealtimeMarket({
            mode,
            symbol,
            marklist,
            enabled,
        })
    const [contractOrderQuantityMode, setContractOrderQuantityMode] = useState(
        CONTRACT_QUANTITY_DISPLAY_MODES.USDT,
    )
    const resolvedContractOrderQuantityUnit = useMemo(() => {
        /*
         * 共享状态只存“显示模式”，具体单位按当前页面 target 再派生。
         * 这样切出当前 symbol 后，不会把上一个页面的 BTC / AAPL.M 残留给别的列表。
         */
        return resolveContractQuantityDisplayUnit(contractOrderQuantityMode, mode, symbol)
    }, [contractOrderQuantityMode, mode, symbol])
    const setContractOrderQuantityUnit = useMemo(
        () => (nextUnit) => {
            /* 兼容旧调用方：把具体单位统一折叠回 USDT / NATIVE 两种模式。 */
            setContractOrderQuantityMode(getContractQuantityDisplayModeFromUnit(nextUnit))
        },
        [],
    )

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
            isConnected,
            setOrderBookStepFilter,
        }),
        [isConnected, orderBook, setOrderBookStepFilter],
    )
    const quantityUnitValue = useMemo(
        () => ({
            contractOrderQuantityMode,
            contractOrderQuantityUnit: resolvedContractOrderQuantityUnit,
            setContractOrderQuantityMode,
            setContractOrderQuantityUnit,
        }),
        [
            contractOrderQuantityMode,
            resolvedContractOrderQuantityUnit,
            setContractOrderQuantityUnit,
        ],
    )
    const value = useMemo(
        () => ({
            market,
            orderBook,
            markPricesMap,
            isConnected,
            setOrderBookStepFilter,
            contractOrderQuantityMode,
            contractOrderQuantityUnit: resolvedContractOrderQuantityUnit,
            setContractOrderQuantityMode,
            setContractOrderQuantityUnit,
        }),
        [
            contractOrderQuantityMode,
            isConnected,
            market,
            orderBook,
            markPricesMap,
            resolvedContractOrderQuantityUnit,
            setContractOrderQuantityUnit,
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
