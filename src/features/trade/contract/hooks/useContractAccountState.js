import { useCallback, useEffect, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'
import { useDispatch, useSelector } from 'react-redux'

import BigNumber from 'bignumber.js'

import { getStockContractPositions, getTrialFundSummary } from '@/api/contract'
import { setTradeContractAccountState } from '@/store/slices/trade-contract-slice'
import { emitter } from '@/utils/bus'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'

function toSafeNumber(value) {
    const nextValue = Number(value)
    return Number.isFinite(nextValue) ? nextValue : 0
}

function toSafeDecimal(value) {
    if (value === null || value === undefined || value === '') {
        return new BigNumber(0)
    }
    // number 先转字符串，避免 19.99 带着二进制误差进入 BigNumber
    const bn = new BigNumber(typeof value === 'number' ? String(value) : value)
    return bn.isFinite() ? bn : new BigNumber(0)
}

function formatUsdtAmount(value) {
    // 余额保留两位 正常展示为0.00  等有需要时在展示为0
    // if (nextValue === 0) return '0'
    return formatNumberWithCommasFixed2(value, '0.00', 2)
}

// 拉取合约账户持仓/余额，写入 Redux。仅缺 symbol 或 contractType 时清零；页面失焦不刷空，回焦立刻重拉后继续轮询。
export function useContractAccountState({ symbol, contractType }) {
    const isFocused = useIsFocused()
    const dispatch = useDispatch()
    const accountState = useSelector((state) => state.tradeContract.accountState)
    const [loading, setLoading] = useState(false)
    // 保存最新的 Redux accountState，供接口失败时回退使用（避免污染 refresh 的依赖导致轮询频繁重建）
    const accountStateRef = useRef(accountState)
    useEffect(() => {
        accountStateRef.current = accountState
    }, [accountState])

    const refresh = useCallback(async () => {
        if (!symbol || !contractType) return

        setLoading(true)
        try {
            const [positionsResult, trialFundResult] = await Promise.allSettled([
                getStockContractPositions({ page: 1, pageSize: 100 }),
                getTrialFundSummary(),
            ])

            const prevState = accountStateRef.current
            const positionsOk = positionsResult.status === 'fulfilled'
            const trialFundOk = trialFundResult.status === 'fulfilled'
            const positionsData = positionsOk ? positionsResult.value?.data || {} : null
            const trialFundData = trialFundOk ? trialFundResult.value?.data || {} : null

            // 接口失败时不重置为空，优先沿用 Redux 中已有的值
            const balance = positionsData ? toSafeNumber(positionsData.balance) : prevState.balance
            const pnlTotal = positionsData
                ? toSafeNumber(positionsData.pnlTotal)
                : prevState.pnlTotal
            const positions = positionsData
                ? Array.isArray(positionsData.posList)
                    ? positionsData.posList
                    : []
                : prevState.positions
            // availableTrialFund  剩余可用体验金
            const remainingTrialFund = trialFundData
                ? toSafeNumber(trialFundData.availableTrialFund)
                : prevState.remainingTrialFund
            const availableBalanceBn = toSafeDecimal(balance).plus(toSafeDecimal(remainingTrialFund))
            const availableBalance = availableBalanceBn.toNumber()

            dispatch(
                setTradeContractAccountState({
                    loading: false,
                    balance,
                    pnlTotal,
                    positions,
                    remainingTrialFund,
                    remainingTrialFundText: `${formatUsdtAmount(remainingTrialFund)} USDT`,
                    availableBalance,
                    availableBalanceText: `${formatUsdtAmount(availableBalanceBn.toFixed())} USDT`,
                }),
            )
        } catch (error) {
            console.warn('[useContractAccountState] fetch failed:', error)
        } finally {
            setLoading(false)
        }
    }, [contractType, dispatch, symbol])

    // 聚焦时立刻拉一次 + 定时轮询；失焦停表，不把 Redux 置空（手动 refresh() 可随时拉取）。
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
            return cleanup
        }

        if (!isFocused) {
            return cleanup
        }

        async function setup() {
            if (!cancelled) {
                await refresh()
            }
            if (cancelled) return
            timerId = setInterval(() => {
                void refresh()
            }, 12000)
        }

        void setup()

        return cleanup
    }, [contractType, dispatch, isFocused, refresh, symbol])

    // 合约记录页撤单等会发 DEALS_DONE；失焦时也刷新 Redux，返回交易页时止盈止损等字段已是最新
    useEffect(() => {
        if (!symbol || !contractType) return undefined

        const onDealsDone = () => {
            void refresh()
        }
        emitter.on('DEALS_DONE', onDealsDone)
        return () => {
            emitter.off('DEALS_DONE', onDealsDone)
        }
    }, [contractType, refresh, symbol])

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
