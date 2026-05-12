import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { useIsFocused } from '@react-navigation/native'

import { getStockContractOrderPriceScaleSnapshot } from '@/api/contract'

// 拉取订单簿快照，作为完整订单簿的初始基线。
export function useContractOrderBookSnapshot({ symbol, contractType, step }) {
    const isFocused = useIsFocused()
    const [orderBook, setOrderBook] = useState({
        asks: [],
        bids: [],
        midPrice: null,
        midPriceSub: null,
        lastUpdateIdStart: null,
        lastUpdateIdEnd: null,
    })
    const [lastUpdatedAt, setLastUpdatedAt] = useState(0)
    const requestIdRef = useRef(0)

    // 请求最新快照，并忽略已经过期的旧请求结果。
    const fetchSnapshot = useCallback(
        async ({ preserveCurrent = false } = {}) => {
            if (!isFocused || !symbol || !step) return
            const requestId = requestIdRef.current + 1
            requestIdRef.current = requestId

            try {
                const res = await getStockContractOrderPriceScaleSnapshot({
                    symbol: String(symbol),
                    coType: contractType,
                    step,
                    with_id: true,
                })

                if (requestId !== requestIdRef.current) return

                if (res?.extra?.code === 0 && res?.data) {
                    const snapshotId = res.data.id ?? res.data.lastUpdateId ?? null
                    setOrderBook({
                        asks: res.data.asks ?? [],
                        bids: res.data.bids ?? [],
                        midPrice: res.data.currentPrice ?? null,
                        midPriceSub: res.data.markPrice ?? res.data.currentPrice ?? null,
                        lastUpdateIdStart: snapshotId,
                        lastUpdateIdEnd: snapshotId,
                    })
                    setLastUpdatedAt(Date.now())
                    return res.data
                }
            } catch (error) {
                if (requestId !== requestIdRef.current) return
                console.warn('[useContractOrderBookSnapshot] fetch failed:', error)
            }
        },
        [isFocused, symbol, contractType, step],
    )

    useEffect(() => {
        requestIdRef.current += 1
        setOrderBook({
            asks: [],
            bids: [],
            midPrice: null,
            midPriceSub: null,
            lastUpdateIdStart: null,
            lastUpdateIdEnd: null,
        })
        setLastUpdatedAt(0)
    }, [symbol, contractType, step])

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
        refetch: fetchSnapshot,
    }
}
