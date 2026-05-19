import { useMemo } from 'react'

import { useMarkPrice } from '@/features/trade/contract/utils/markPriceStore'

function hasPrice(value) {
    return value !== undefined && value !== null && value !== ''
}

export function isSameTradeSymbol(a, b) {
    const normalize = (value) =>
        String(value || '')
            .toUpperCase()
            .replace(/\.M$/i, '')
            .replace(/USDT$/i, '')
            .replace(/[^A-Z0-9]/g, '')

    const left = normalize(a)
    const right = normalize(b)
    if (!left || !right) return false
    return left === right || left.includes(right) || right.includes(left)
}

/**
 * 与顶栏行情一致的限价参考价：实时行情 > 合约详情 > mark 价。
 */
export function useContractBestPrice(symbol, { market, contractDetail } = {}) {
    const markPrice = useMarkPrice(symbol)

    return useMemo(() => {
        const canUseMarketPrice =
            hasPrice(market?.latestPrice) &&
            (!market?.symbol || isSameTradeSymbol(market.symbol, symbol))
        const marketPrice = canUseMarketPrice ? market.latestPrice : null
        const detailPrice =
            isSameTradeSymbol(contractDetail?.symbol, symbol) && hasPrice(contractDetail?.price)
                ? contractDetail.price
                : null
        const fallbackMarkPrice = hasPrice(markPrice) ? markPrice : null

        if (marketPrice != null) {
            return { bestPrice: String(marketPrice), isFromMarket: true }
        }
        if (detailPrice != null) {
            return { bestPrice: String(detailPrice), isFromMarket: false }
        }
        if (fallbackMarkPrice != null) {
            return { bestPrice: String(fallbackMarkPrice), isFromMarket: false }
        }
        return { bestPrice: '', isFromMarket: false }
    }, [
        contractDetail?.price,
        contractDetail?.symbol,
        markPrice,
        market?.latestPrice,
        market?.symbol,
        symbol,
    ])
}
