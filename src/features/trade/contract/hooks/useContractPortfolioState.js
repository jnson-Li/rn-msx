import { useCallback, useEffect, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { getStockContractLimitOrders, getStockContractPositions } from '@/api/contract'

export function useContractPortfolioState() {
    const isFocused = useIsFocused()
    const [activeTab, setActiveTab] = useState('positions')
    const [positions, setPositions] = useState([])
    const [orders, setOrders] = useState([])
    const [positionsLoading, setPositionsLoading] = useState(false)
    const [ordersLoading, setOrdersLoading] = useState(false)

    const refreshPositions = useCallback(async () => {
        if (!isFocused) return

        setPositionsLoading(true)
        try {
            const res = await getStockContractPositions({ page: 1, pageSize: 100 })
            setPositions(Array.isArray(res?.data?.posList) ? res.data.posList : [])
        } catch (error) {
            console.warn('[useContractPortfolioState] positions fetch failed:', error)
        } finally {
            setPositionsLoading(false)
        }
    }, [isFocused])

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

    const refreshAll = useCallback(async () => {
        await Promise.all([refreshPositions(), refreshOrders()])
    }, [refreshOrders, refreshPositions])

    useEffect(() => {
        if (!isFocused) {
            setPositions([])
            setOrders([])
            return
        }

        refreshAll()

        const timer = setInterval(() => {
            if (activeTab === 'orders') {
                refreshOrders()
                return
            }
            refreshPositions()
        }, 4000)

        return () => {
            clearInterval(timer)
        }
    }, [activeTab, isFocused, refreshAll, refreshOrders, refreshPositions])

    return {
        activeTab,
        setActiveTab,
        positions,
        orders,
        positionsLoading,
        ordersLoading,
        refreshPositions,
        refreshOrders,
        refreshAll,
    }
}
