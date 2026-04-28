import { useCallback, useEffect, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { getStockContractLimitOrders } from '@/api/contract'

export function useContractPortfolioState() {
    const isFocused = useIsFocused()
    const [activeTab, setActiveTab] = useState('positions')
    const [orders, setOrders] = useState([])
    const [ordersLoading, setOrdersLoading] = useState(false)

    const refreshOrders = useCallback(async () => {
        if (!isFocused) return

        setOrdersLoading(true)
        try {
            const res = await getStockContractLimitOrders({ page: 1, pageSize: 100 })
            setOrders(Array.isArray(res?.data) ? res.data : [])
        } catch (error) {
            console.warn('[useContractPortfolioState] orders fetch failed:', error)
        } finally {
            setOrdersLoading(false)
        }
    }, [isFocused])

    useEffect(() => {
        if (!isFocused) {
            setOrders([])
            return
        }

        refreshOrders()

        const timer = setInterval(() => {
            refreshOrders()
        }, 4000)

        return () => {
            clearInterval(timer)
        }
    }, [isFocused, refreshOrders])

    return {
        activeTab,
        setActiveTab,
        orders,
        ordersLoading,
        refreshOrders,
    }
}
