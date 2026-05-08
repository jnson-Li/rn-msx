import { useCallback, useEffect, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'
import { useDispatch, useSelector } from 'react-redux'

import { getStockContractPositions } from '@/api/contract'
import { setTradeContractAccountState } from '@/store/slices/trade-contract-slice'

function toSafeNumber(value) {
    const nextValue = Number(value)
    return Number.isFinite(nextValue) ? nextValue : 0
}

function formatUsdtAmount(value) {
    const nextValue = toSafeNumber(value)
    if (nextValue === 0) return '0'
    return nextValue.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })
}

export function useContractAccountState({ symbol, contractType }) {
    const isFocused = useIsFocused()
    const dispatch = useDispatch()
    const accountState = useSelector((state) => state.tradeContract.accountState)
    const [loading, setLoading] = useState(false)

    const refresh = useCallback(async () => {
        if (!isFocused) return
        if (!symbol || !contractType) return

        setLoading(true)
        try {
            const res = await getStockContractPositions({ page: 1, pageSize: 100 })
            const data = res?.data || {}
            const balance = toSafeNumber(data.balance)
            const pnlTotal = toSafeNumber(data.pnlTotal)
            const positions = Array.isArray(data.posList) ? data.posList : []
            const availableBalance = balance
            dispatch(
                setTradeContractAccountState({
                    loading: false,
                    balance,
                    pnlTotal,
                    positions,
                    availableBalance,
                    availableBalanceText: `${formatUsdtAmount(availableBalance)} USDT`,
                }),
            )
        } catch (error) {
            console.warn('[useContractAccountState] fetch failed:', error)
        } finally {
            setLoading(false)
        }
    }, [contractType, dispatch, isFocused, symbol])

    useEffect(() => {
        if (!isFocused || !symbol || !contractType) {
            dispatch(
                setTradeContractAccountState({
                    loading: false,
                    balance: 0,
                    pnlTotal: 0,
                    positions: [],
                    availableBalance: 0,
                    availableBalanceText: '0.00 USDT',
                }),
            )
            return
        }

        refresh()

        const timer = setInterval(() => {
            refresh()
        }, 4000)

        return () => {
            clearInterval(timer)
        }
    }, [contractType, dispatch, isFocused, refresh, symbol])

    // console.log('[ useContractAccountState ] >', accountState)
    return {
        loading,
        balance: accountState.balance,
        pnlTotal: accountState.pnlTotal,
        positions: accountState.positions,
        availableBalance: accountState.availableBalance,
        availableBalanceText: accountState.availableBalanceText,
        refresh,
    }
}
