import { useEffect } from 'react'
import { useDispatch } from 'react-redux'

import { getStockContractDetailBySymbol } from '@/api/contract'
import { setTradeContractDetail } from '@/store/slices/trade-contract-slice'

export function useContractPageBootstrap(symbol) {
    const dispatch = useDispatch()

    useEffect(() => {
        let cancelled = false

        if (!symbol) {
            dispatch(setTradeContractDetail(null))
            return undefined
        }

        // 换币先清空，避免顶栏用旧详情/WS 提前揭开骨架
        dispatch(setTradeContractDetail(null))

        const run = async () => {
            try {
                const detailRes = await getStockContractDetailBySymbol(symbol)
                const detail = detailRes?.data

                if (!detail || cancelled) return

                dispatch(setTradeContractDetail(detail))
            } catch (error) {
                console.warn('[useContractPageBootstrap] bootstrap failed:', error)
            }
        }

        run()

        return () => {
            cancelled = true
        }
    }, [dispatch, symbol])
}
