import { useCallback, useEffect, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { getStockContractLimitOrders } from '@/api/contract'
import { emitter } from '@/utils/bus'

// 底部「当前委托」列表与 Tab 状态。失焦不清空列表；回焦立刻重拉后继续轮询。
export function useContractPortfolioState() {
    const isFocused = useIsFocused()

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

    // 聚焦时立刻拉一次 + 定时拉单；失焦停表保留 orders（手动 refreshOrders() 可随时拉取）。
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
            return cleanup
        }

        async function setup() {
            if (!cancelled) {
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

    // 合约记录页撤单等会发 DEALS_DONE；同步刷新交易页当前委托列表
    useEffect(() => {
        const onDealsDone = () => {
            void refreshOrders()
        }
        emitter.on('DEALS_DONE', onDealsDone)
        return () => {
            emitter.off('DEALS_DONE', onDealsDone)
        }
    }, [refreshOrders])

    return {
        activeTab,
        setActiveTab,
        orders,
        ordersLoading,
        refreshOrders,
    }
}
