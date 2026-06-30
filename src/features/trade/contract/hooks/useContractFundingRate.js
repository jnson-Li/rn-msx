import { useCallback, useEffect, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { getContractFundingRate } from '@/api/contract'
import { useCountDown } from '@/hooks/useCountDown'

export function useContractFundingRate({ symbol, contractType }) {
    const isFocused = useIsFocused()
    const countdownTimeoutRef = useRef(null)
    const [moneyRate, setMoneyRate] = useState({})

    const { hours, minutes, seconds } = useCountDown(moneyRate?.fundingTime || 0, true)

    const fetchFundingRate = useCallback(async () => {
        if (!isFocused) return
        if (!symbol || !contractType) return

        try {
            const res = await getContractFundingRate({
                coType: contractType,
                symbol: String(symbol),
            })
            if (res?.data) {
                setMoneyRate(res.data)
            }
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.warn('[useContractFundingRate] fetch failed:', error)
                setMoneyRate({})
            }
        }
    }, [contractType, isFocused, symbol])

    useEffect(() => {
        if (symbol) {
            fetchFundingRate()
        }
    }, [fetchFundingRate, symbol])

    useEffect(() => {
        if (hours > 0 || minutes > 0 || seconds > 1) return

        const isZero = (value) => value === 0 || value === '0' || value === '00'
        if (isZero(hours) && isZero(minutes) && isZero(seconds) && moneyRate?.fundingTime) {
            if (countdownTimeoutRef.current) clearTimeout(countdownTimeoutRef.current)
            countdownTimeoutRef.current = setTimeout(() => {
                fetchFundingRate()
            }, 1000)
        }
    }, [fetchFundingRate, hours, minutes, moneyRate?.fundingTime, seconds])

    useEffect(() => {
        if (!isFocused) return

        return () => {
            if (countdownTimeoutRef.current) {
                clearTimeout(countdownTimeoutRef.current)
            }
        }
    }, [isFocused])

    return {
        moneyRate,
        hours,
        minutes,
        seconds,
        refreshFundingRate: fetchFundingRate,
    }
}
