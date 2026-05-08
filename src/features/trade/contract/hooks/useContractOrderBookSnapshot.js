import { useCallback, useEffect, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { getStockContractOrderPriceScaleSnapshot } from '@/api/contract'

export function useContractOrderBookSnapshot({ symbol, contractType, step }) {
    const isFocused = useIsFocused()
    const [orderBook, setOrderBook] = useState({ asks: [], bids: [], midPrice: null })

    const fetchSnapshot = useCallback(async () => {
        if (!isFocused || !symbol || !step) return
        try {
            const res = await getStockContractOrderPriceScaleSnapshot({
                symbol: String(symbol),
                coType: contractType,
                step,
            })
            if (res?.extra?.code === 0 && res?.data) {
                setOrderBook({
                    asks: res.data.asks ?? [],
                    bids: res.data.bids ?? [],
                    midPrice: res.data.currentPrice ?? null,
                })
            }
        } catch (error) {
            console.warn('[useContractOrderBookSnapshot] fetch failed:', error)
        }
    }, [isFocused, symbol, contractType, step])

    useEffect(() => {
        fetchSnapshot()
    }, [fetchSnapshot])

    return orderBook
}
