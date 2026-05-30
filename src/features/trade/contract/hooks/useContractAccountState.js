import { useCallback, useEffect, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'
import { useDispatch, useSelector } from 'react-redux'

import { getStockContractPositions, getTrialFundSummary } from '@/api/contract'
import { setTradeContractAccountState } from '@/store/slices/trade-contract-slice'

function toSafeNumber(value) {
    const nextValue = Number(value)
    return Number.isFinite(nextValue) ? nextValue : 0
}

function formatUsdtAmount(value) {
    const nextValue = toSafeNumber(value)
    // 余额保留两位 正常展示为0.00  等有需要时在展示为0
    // if (nextValue === 0) return '0'
    return nextValue.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })
}

// 拉取合约账户持仓/余额，写入 Redux。仅缺 symbol 或 contractType 时清零；页面失焦不刷空也不立刻重拉，回焦跳过首次请求后继续 4s 轮询。
export function useContractAccountState({ symbol, contractType }) {
    const isFocused = useIsFocused()
    const dispatch = useDispatch()
    const accountState = useSelector((state) => state.tradeContract.accountState)
    const [loading, setLoading] = useState(false)
    const prevFocusedRef = useRef(false)
    const skipImmediateRefreshAfterBlurRef = useRef(false)

    const refresh = useCallback(async () => {
        if (!symbol || !contractType) return

        setLoading(true)
        try {
            const [positionsResult, trialFundResult] = await Promise.allSettled([
                getStockContractPositions({ page: 1, pageSize: 100 }),
                getTrialFundSummary(),
            ])

            const positionsData =
                positionsResult.status === 'fulfilled' ? positionsResult.value?.data || {} : {}
            const trialFundData =
                trialFundResult.status === 'fulfilled' ? trialFundResult.value?.data || {} : {}

            const balance = toSafeNumber(positionsData.balance)
            const pnlTotal = toSafeNumber(positionsData.pnlTotal)
            const positions = Array.isArray(positionsData.posList) ? positionsData.posList : []
            const remainingTrialFund = toSafeNumber(trialFundData.remainingTrialFund)
            const availableBalance = balance + remainingTrialFund

            dispatch(
                setTradeContractAccountState({
                    loading: false,
                    balance,
                    pnlTotal,
                    positions,
                    remainingTrialFund,
                    remainingTrialFundText: `${formatUsdtAmount(remainingTrialFund)} USDT`,
                    availableBalance,
                    availableBalanceText: `${formatUsdtAmount(availableBalance)} USDT`,
                }),
            )
        } catch (error) {
            console.warn('[useContractAccountState] fetch failed:', error)
        } finally {
            setLoading(false)
        }
    }, [contractType, dispatch, symbol])

    // 聚焦时首轮 + 定时轮询；失焦停表，不把 Redux 置空（手动 refresh() 可随时拉取）。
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

        if (!symbol || !contractType) {
            dispatch(
                setTradeContractAccountState({
                    loading: false,
                    balance: 0,
                    pnlTotal: 0,
                    positions: [],
                    remainingTrialFund: 0,
                    remainingTrialFundText: '0.00 USDT',
                    availableBalance: 0,
                    availableBalanceText: '0.00 USDT',
                }),
            )
            prevFocusedRef.current = false
            return cleanup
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
                await refresh()
            }
            if (cancelled) return
            timerId = setInterval(() => {
                void refresh()
            }, 4000)
        }

        void setup()

        return cleanup
    }, [contractType, dispatch, isFocused, refresh, symbol])

    return {
        loading,
        balance: accountState.balance,
        pnlTotal: accountState.pnlTotal,
        positions: accountState.positions,
        remainingTrialFund: accountState.remainingTrialFund,
        remainingTrialFundText: accountState.remainingTrialFundText,
        availableBalance: accountState.availableBalance,
        availableBalanceText: accountState.availableBalanceText,
        refresh,
    }
}
