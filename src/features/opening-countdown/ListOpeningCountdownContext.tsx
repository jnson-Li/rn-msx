import React, { createContext, useContext, useMemo, type ReactNode } from 'react'

import { useMarketListOpeningStatusPoll } from './useMarketListOpeningStatusPoll'

type ListOpeningCountdownPoll = ReturnType<typeof useMarketListOpeningStatusPoll>

const ListOpeningCountdownContext = createContext<ListOpeningCountdownPoll | null>(null)

type StatusInfoRequest = {
    type: number
    symbolType: number
    symbolCode: string
} | null

type ProviderProps = {
    mainTabKey?: string
    categoryKey?: string
    quoteMap?: Record<string, object>
    getItemKey: (item: object, index?: number) => string
    /** 列表行数据：HTTP open_status===1（已开盘）时出队 */
    items?: object[]
    enabled?: boolean
    /** 覆盖默认 status 入参映射（搜索 hot/all 等） */
    resolveRequestItem?: (params: {
        mainTab?: string
        category?: string
        item?: object
    }) => StatusInfoRequest
    children: ReactNode
}

export function ListOpeningCountdownProvider({
    mainTabKey,
    categoryKey,
    quoteMap,
    getItemKey,
    items,
    enabled = true,
    resolveRequestItem,
    children,
}: ProviderProps) {
    const poll = useMarketListOpeningStatusPoll({
        mainTabKey,
        categoryKey,
        quoteMap,
        getItemKey,
        items,
        enabled,
        resolveRequestItem,
    })

    const value = useMemo(() => poll, [poll])

    return (
        <ListOpeningCountdownContext.Provider value={value}>
            {children}
        </ListOpeningCountdownContext.Provider>
    )
}

export function useListOpeningCountdownContext() {
    return useContext(ListOpeningCountdownContext)
}

export default ListOpeningCountdownProvider
