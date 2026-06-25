import { useMemo } from 'react'
import { useSelector } from 'react-redux'

import { lookupWhitelistConfig } from '@/features/trade/shared/utils/contractV2Whitelist'

/**
 * 根据合约 WS v2 白名单，判断指定 symbol 应该走哪条行情通道。
 *
 * @param {string} symbol 当前合约交易对（可带或不带计价币，如 "OP" / "OPUSDT"）
 * @returns {{
 *   version: 'v1' | 'v2' | 'loading',
 *   isV2: boolean,
 *   config: null | {
 *     symbol: string,
 *     name: string,
 *     nameZh: string,
 *     type: number | null,
 *     depthLevels: number[],
 *     pricePrecision: number | null,
 *     volPrecision: number | null,
 *   },
 * }}
 */
export function useContractWsVersion(symbol) {
    const status = useSelector((state) => state.contractWsV2.status)
    const configBySymbol = useSelector((state) => state.contractWsV2.configBySymbol)

    return useMemo(() => {
        const config = lookupWhitelistConfig(configBySymbol, symbol)

        if (config) {
            return { version: 'v2', isV2: true, config }
        }

        // 白名单还没就绪（首次加载中）时返回 loading，调用方可据此决定是否延迟订阅
        if (status === 'idle' || status === 'loading') {
            return { version: 'loading', isV2: false, config: null }
        }

        return { version: 'v1', isV2: false, config: null }
    }, [configBySymbol, status, symbol])
}
