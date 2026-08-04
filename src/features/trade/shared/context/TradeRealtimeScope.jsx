import React, { createContext, useCallback, useContext, useMemo, useState } from 'react'

import { TradeRealtimeProvider } from '@/features/trade/shared/context/TradeRealtimeContext'

/** 需要保持交易 WebSocket 连接的路由（叶子节点 name） */
const TRADE_REALTIME_ROUTE_NAMES = new Set([
    'ContractPage',
    'TradeDetails',
    'Stonks100DetailsV2',
    'Stonks100ChartDetailsV2',
    'ContractDetails',
])

export function getFocusedRouteName(state) {
    if (!state?.routes?.length) return undefined

    const route = state.routes[state.index ?? 0]
    if (!route) return undefined

    if (route.state) {
        return getFocusedRouteName(route.state)
    }

    return route.name
}

export function isTradeRealtimeRouteActive(state) {
    return TRADE_REALTIME_ROUTE_NAMES.has(getFocusedRouteName(state) ?? '')
}

const TradeRealtimeTargetContext = createContext(null)

export function useSetTradeRealtimeTarget() {
    const ctx = useContext(TradeRealtimeTargetContext)
    if (!ctx) {
        throw new Error('useSetTradeRealtimeTarget must be used within TradeRealtimeScope')
    }
    return ctx.setTarget
}

export default function TradeRealtimeScope({ routesActive = false, children }) {
    const [target, setTargetState] = useState({
        mode: 'spot',
        symbol: '',
        marklist: [],
    })

    const setTarget = useCallback((next) => {
        if (!next) return
        setTargetState((prev) => ({
            mode: next.mode ?? prev.mode,
            symbol: next.symbol ?? prev.symbol,
            marklist: next.marklist ?? prev.marklist,
        }))
    }, [])

    const targetApi = useMemo(() => ({ setTarget }), [setTarget])

    return (
        <TradeRealtimeTargetContext.Provider value={targetApi}>
            <TradeRealtimeProvider
                enabled={routesActive && target.mode !== 'cryptoSpot'}
                mode={target.mode}
                symbol={target.symbol}
                marklist={target.marklist}
            >
                {children}
            </TradeRealtimeProvider>
        </TradeRealtimeTargetContext.Provider>
    )
}
