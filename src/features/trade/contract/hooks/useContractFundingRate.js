import { useCallback, useEffect, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { getContractFundingRate } from '@/api/contract'
import { useCountDown } from '@/hooks/useCountDown'

const POLL_INTERVAL = 5000

export function useContractFundingRate({ symbol, contractType }) {
    const isFocused = useIsFocused()
    const countdownTimeoutRef = useRef(null)
    const pollIntervalRef = useRef(null)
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
                setMoneyRate((prev) => {
                    // 费率未变化时不更新，避免倒计时被重置
                    if (prev?.fundingRate === res.data.fundingRate) return prev
                    return res.data
                })
            }
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.warn('[useContractFundingRate] fetch failed:', error)
                // 网络错误时保留上一次数据，不清空
            }
        }
    }, [contractType, isFocused, symbol])

    useEffect(() => {
        if (!symbol || !isFocused) return

        fetchFundingRate()

        pollIntervalRef.current = setInterval(() => {
            fetchFundingRate()
        }, POLL_INTERVAL)

        return () => {
            if (pollIntervalRef.current) {
                clearInterval(pollIntervalRef.current)
                pollIntervalRef.current = null
            }
        }
    }, [fetchFundingRate, symbol, isFocused])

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
