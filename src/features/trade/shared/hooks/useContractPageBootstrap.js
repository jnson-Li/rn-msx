import { useEffect } from 'react'
import { useDispatch } from 'react-redux'

import { getStockContractDetailBySymbol, getStockContractUserConfig } from '@/api/contract'
import { setCurrentContract, setContractUserConfig } from '@/store/slices/contractslices'

export function useContractPageBootstrap(symbol) {
    const dispatch = useDispatch()

    useEffect(() => {
        let cancelled = false

        if (!symbol) return

        const run = async () => {
            try {
                const detailRes = await getStockContractDetailBySymbol(symbol)
                const detail = detailRes?.data

                if (!detail || cancelled) return

                dispatch(setCurrentContract(detail))

                if (!detail?.symbol || !detail?.type) return

                const configRes = await getStockContractUserConfig({
                    coType: detail.type,
                    symbol: String(detail.symbol),
                })

                if (cancelled) return

                if (configRes?.data) {
                    dispatch(setContractUserConfig(configRes.data))
                }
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
