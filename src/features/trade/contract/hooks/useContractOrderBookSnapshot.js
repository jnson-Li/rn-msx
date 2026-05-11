import { useCallback, useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { useIsFocused } from '@react-navigation/native'

import { getStockContractOrderPriceScaleSnapshot } from '@/api/contract'

export function useContractOrderBookSnapshot({ symbol, contractType, step }) {
    const isFocused = useIsFocused()
    const [orderBook, setOrderBook] = useState({ asks: [], bids: [], midPrice: null })
    const [lastUpdatedAt, setLastUpdatedAt] = useState(0)

    const fetchSnapshot = useCallback(
        async ({ preserveCurrent = false } = {}) => {
            if (!isFocused || !symbol || !step) return

            // Clear only when the request context changes. Foreground refreshes
            // keep the previous snapshot on screen to avoid visual flashing.
            if (!preserveCurrent) {
                setOrderBook({ asks: [], bids: [], midPrice: null })
            }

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
                    setLastUpdatedAt(Date.now())
                }
            } catch (error) {
                console.warn('[useContractOrderBookSnapshot] fetch failed:', error)
            }
        },
        [isFocused, symbol, contractType, step],
    )

    useEffect(() => {
        fetchSnapshot()
    }, [fetchSnapshot])

    useEffect(() => {
        const subscription = AppState.addEventListener('change', (nextState) => {
            if (nextState === 'active') {
                fetchSnapshot({ preserveCurrent: true })
            }
        })

        return () => {
            subscription.remove()
        }
    }, [fetchSnapshot])

    return {
        orderBook,
        lastUpdatedAt,
    }
}
