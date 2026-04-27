import { useCallback, useEffect, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { getStockContractPositions } from '@/api/contract'

function toSafeNumber(value) {
    const nextValue = Number(value)
    return Number.isFinite(nextValue) ? nextValue : 0
}

function formatUsdtAmount(value) {
    const nextValue = toSafeNumber(value)
    return nextValue.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })
}

export function useContractAccountState({ symbol, contractType }) {
    const isFocused = useIsFocused()
    const [loading, setLoading] = useState(false)
    const [balance, setBalance] = useState(0)
    const [pnlTotal, setPnlTotal] = useState(0)
    const [positions, setPositions] = useState([])

    const refresh = useCallback(async () => {
        if (!isFocused) return
        if (!symbol || !contractType) return

        setLoading(true)
        try {
            const res = await getStockContractPositions({ page: 1, pageSize: 100 })
            const data = res?.data || {}
            setBalance(toSafeNumber(data.balance))
            setPnlTotal(toSafeNumber(data.pnlTotal))
            setPositions(Array.isArray(data.posList) ? data.posList : [])
        } catch (error) {
            console.warn('[useContractAccountState] fetch failed:', error)
        } finally {
            setLoading(false)
        }
    }, [contractType, isFocused, symbol])

    useEffect(() => {
        if (!isFocused || !symbol || !contractType) {
            setBalance(0)
            setPnlTotal(0)
            setPositions([])
            return
        }

        refresh()

        const timer = setInterval(() => {
            refresh()
        }, 4000)

        return () => {
            clearInterval(timer)
        }
    }, [contractType, isFocused, refresh, symbol])

    const availableBalance = balance + Math.min(pnlTotal, 0)
    const availableBalanceText = `${formatUsdtAmount(availableBalance)} USDT`

    return {
        loading,
        balance,
        pnlTotal,
        positions,
        availableBalance,
        availableBalanceText,
        refresh,
    }
}
