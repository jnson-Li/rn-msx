import { useCallback, useEffect, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { getStockContractOrderPriceScale } from '@/api/contract'

// const CRYPTO_CONTRACT_TYPE = 3

export function useContractOrderBookSteps({ symbol, contractType, isV2 = false }) {
    const isFocused = useIsFocused()
    const [steps, setSteps] = useState([])
    const [loading, setLoading] = useState(false)

    const fetchSteps = useCallback(async () => {
        if (!isFocused) return
        if (!symbol) {
            setSteps([])
            return
        }

        setLoading(true)
        try {
            const res = await getStockContractOrderPriceScale({
                symbol: String(symbol),
                coType: contractType,
                isV2,
            })
            if (res?.extra?.code === 0 && Array.isArray(res?.data?.steps)) {
                setSteps(res.data.steps)
            } else {
                setSteps([])
            }
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.warn('[useContractOrderBookSteps] fetch failed:', error)
            }
            setSteps([])
        } finally {
            setLoading(false)
        }
    }, [contractType, isFocused, symbol, isV2])

    useEffect(() => {
        fetchSteps()
    }, [fetchSteps])

    return { steps, loading, refetch: fetchSteps }
}
