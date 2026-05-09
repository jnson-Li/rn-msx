import { useCallback, useEffect, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { getStockContractLimitOrders } from '@/api/contract'

// 底部「当前委托」列表与 Tab 状态。失焦不清空列表、不立刻重拉；回焦跳过首次请求后继续 4s 轮询。
export function useContractPortfolioState() {
    const isFocused = useIsFocused()
    const prevFocusedRef = useRef(false)
    const skipImmediateRefreshAfterBlurRef = useRef(false)

    const [activeTab, setActiveTab] = useState('positions')
    const [orders, setOrders] = useState([])
    const [ordersLoading, setOrdersLoading] = useState(false)

    const refreshOrders = useCallback(async () => {
        setOrdersLoading(true)
        try {
            const res = await getStockContractLimitOrders({ page: 1, pageSize: 100 })
            setOrders(Array.isArray(res?.data) ? res.data : [])
        } catch (error) {
            console.warn('[useContractPortfolioState] orders fetch failed:', error)
        } finally {
            setOrdersLoading(false)
        }
    }, [])

    // 聚焦时首轮 + 定时拉单；失焦停表保留 orders（手动 refreshOrders() 可随时拉取）。
    useEffect(() => {
        let timerId = null
        let cancelled = false

        const cleanup = () => {
            cancelled = true
            if (timerId != null) {
                clearInterval(timerId)
                timerId = null
            }
        }

        if (!isFocused) {
            if (prevFocusedRef.current) {
                skipImmediateRefreshAfterBlurRef.current = true
            }
            prevFocusedRef.current = false
            return cleanup
        }

        prevFocusedRef.current = true

        const skipImmediate = skipImmediateRefreshAfterBlurRef.current
        skipImmediateRefreshAfterBlurRef.current = false

        async function setup() {
            if (!skipImmediate && !cancelled) {
                await refreshOrders()
            }
            if (cancelled) return
            timerId = setInterval(() => {
                void refreshOrders()
            }, 8000)
        }

        void setup()

        return cleanup
    }, [isFocused, refreshOrders])

    return {
        activeTab,
        setActiveTab,
        orders,
        ordersLoading,
        refreshOrders,
    }
}
