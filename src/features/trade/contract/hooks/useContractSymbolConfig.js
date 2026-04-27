import { useCallback, useEffect, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

import { getStockContractUserConfig } from '@/api/contract'

export function useContractSymbolConfig({ symbol, contractType }) {
    const isFocused = useIsFocused()
    const [config, setConfig] = useState(null)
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
            setConfig(nextConfig)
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
        setConfig((prev) => ({
            ...(prev || {}),
            ...patch,
        }))
    }, [])

    useEffect(() => {
        if (!isFocused || !symbol || !contractType) {
            setConfig(null)
            return
        }

        refreshConfig()
    }, [contractType, isFocused, refreshConfig, symbol])

    return {
        config,
        loading,
        refreshConfig,
        patchConfig,
    }
}
