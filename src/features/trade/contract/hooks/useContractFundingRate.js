import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { getContractFundingRate } from '@/api/contract'
import { useCountDown } from '@/hooks/useCountDown'

const POLL_INTERVAL = 5000

export function useContractFundingRate({ symbol, contractType }) {
    const isFocused = useIsFocused()
    const countdownTimeoutRef = useRef(null)
    const pollIntervalRef = useRef(null)
    const countdownMarketKeyRef = useRef('')
    const fetchIdRef = useRef(0)
    const [moneyRate, setMoneyRate] = useState({})

    const hasCountdown = Number(moneyRate?.fundingTime) > 0
    const { hours, minutes, seconds } = useCountDown(
        hasCountdown ? moneyRate.fundingTime : 0,
        true,
    )

    const fetchFundingRate = useCallback(async ({ syncCountdown = false } = {}) => {
        if (!isFocused) return
        if (!symbol || !contractType) return

        const fetchId = fetchIdRef.current

        try {
            const res = await getContractFundingRate({
                coType: contractType,
                symbol: String(symbol),
            })
            if (fetchId !== fetchIdRef.current) return
            if (res?.data) {
                const marketKey = `${symbol}:${contractType}`
                setMoneyRate((prev) => {
                    const isFirstForMarket = countdownMarketKeyRef.current !== marketKey
                    if (isFirstForMarket || syncCountdown || !prev?.fundingTime) {
                        countdownMarketKeyRef.current = marketKey
                        return res.data
                    }
                    // 轮询只更新资金费率，保留首次锚定的倒计时
                    return {
                        ...res.data,
                        fundingTime: prev.fundingTime,
                    }
                })
            }
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.warn('[useContractFundingRate] fetch failed:', error)
                // 网络错误时保留上一次数据，不清空
            }
        }
    }, [contractType, isFocused, symbol])

    // 离开页面 / 切换合约时先丢掉旧倒计时。
    // useCountDown 失焦时不会把内部 timeLeft 清零，必须让 hasCountdown=false，
    // 否则再进入会先画出上次锚定的剩余时间。
    useLayoutEffect(() => {
        fetchIdRef.current += 1
        countdownMarketKeyRef.current = ''
        setMoneyRate((prev) => {
            if (prev?.fundingTime == null) return prev
            return { ...prev, fundingTime: undefined }
        })
        if (countdownTimeoutRef.current) {
            clearTimeout(countdownTimeoutRef.current)
            countdownTimeoutRef.current = null
        }
    }, [contractType, isFocused, symbol])

    useEffect(() => {
        if (!symbol || !isFocused) return

        fetchFundingRate({ syncCountdown: true })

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
                fetchFundingRate({ syncCountdown: true })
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
        hours: hasCountdown ? hours : '00',
        minutes: hasCountdown ? minutes : '00',
        seconds: hasCountdown ? seconds : '00',
        refreshFundingRate: fetchFundingRate,
    }
}
