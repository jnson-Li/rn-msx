import { useMemo } from 'react'
import { useSelector } from 'react-redux'

import { lookupWhitelistConfig } from '@/features/trade/shared/utils/contractV2Whitelist'

function normalizeSpotLookupSymbol(symbol) {
    return String(symbol || '')
        .replace(/\.M$/i, '')
        .toUpperCase()
}

/**
 * 根据现货订单簿 v2 白名单，判断指定 symbol 走撮合增量（v2）还是假盘全量（v1）。
 *
 * @param {string} symbol
 * @returns {{
 *   version: 'v1' | 'v2' | 'loading',
 *   isV2: boolean,
 *   config: null | object,
 * }}
 */
export function useSpotOrderBookVersion(symbol) {
    const status = useSelector((state) => state.spotOrderBookV2.status)
    const configBySymbol = useSelector((state) => state.spotOrderBookV2.configBySymbol)

    return useMemo(() => {
        const lookupSymbol = normalizeSpotLookupSymbol(symbol)
        const config = lookupWhitelistConfig(configBySymbol, lookupSymbol)

        if (config) {
            return { version: 'v2', isV2: true, config }
        }

        if (status === 'idle' || status === 'loading') {
            return { version: 'loading', isV2: false, config: null }
        }

        return { version: 'v1', isV2: false, config: null }
    }, [configBySymbol, status, symbol])
}
