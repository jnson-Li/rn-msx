import { useCallback, useEffect, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'
import { useDispatch, useSelector } from 'react-redux'

import { getStockContractUserConfig } from '@/api/contract'
import {
    patchTradeContractConfig,
    setTradeContractConfig,
} from '@/store/slices/trade-contract-slice'

export function useContractSymbolConfig({ symbol, contractType }) {
    const isFocused = useIsFocused()
    const dispatch = useDispatch()
    const config = useSelector((state) => state.tradeContract.currentConfig)
    const [loading, setLoading] = useState(false)

    const refreshConfig = useCallback(async () => {
        if (!isFocused) return null
        if (!symbol || !contractType) return null

        setLoading(true)
        try {
            const res = await getStockContractUserConfig({
                coType: contractType,
                symbol: String(symbol),
            })
            const nextConfig = res?.data || null
            dispatch(setTradeContractConfig(nextConfig))
            return nextConfig
        } catch (error) {
            console.warn('[useContractSymbolConfig] fetch failed:', error)
            return null
        } finally {
            setLoading(false)
        }
    }, [contractType, isFocused, symbol])

    const patchConfig = useCallback((patch) => {
        if (!patch) return
        dispatch(patchTradeContractConfig(patch))
    }, [dispatch])

    useEffect(() => {
        if (!isFocused || !symbol || !contractType) {
            dispatch(setTradeContractConfig(null))
            return
        }

        refreshConfig()
    }, [contractType, dispatch, isFocused, refreshConfig, symbol])

    return {
        config,
        loading,
        refreshConfig,
        patchConfig,
    }
}
