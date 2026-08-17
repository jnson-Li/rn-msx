import { useCallback, useEffect, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { getStockContractOrderPriceScaleSnapshot } from '@/api/contract'

// 拉取订单簿快照，作为完整订单簿的初始基线。
export function useContractOrderBookSnapshot({ symbol, contractType, step, isV2 = false }) {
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
    const fetchSnapshot = useCallback(async () => {
        if (!isFocused || !symbol || !step) return
        const requestId = requestIdRef.current + 1
        requestIdRef.current = requestId

        try {
            const res = await getStockContractOrderPriceScaleSnapshot({
                symbol: String(symbol),
                coType: contractType,
                step,
                with_id: true,
                isV2,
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
    }, [isFocused, symbol, contractType, step, isV2])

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
        // 换步进不清空：保留上一档快照直到新请求返回，避免 K 线详情 ScrollView 高度骤降弹回顶部
    }, [symbol, contractType])

    useEffect(() => {
        fetchSnapshot()
    }, [fetchSnapshot])

    return {
        orderBook,
        lastUpdatedAt,
        refetch: fetchSnapshot,
    }
}
