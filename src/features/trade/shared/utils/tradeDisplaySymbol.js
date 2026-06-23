import { normalizeRwaChartSymbol } from '@/utils/rwaSpotChartNav'

/** RWA 合约：NVDA → NVDAUSDT（已带 USDT 则不重复拼接） */
const formatRwaContractDisplaySymbol = (symbol) => {
    const normalized = String(symbol ?? '')
        .replace(/\.M$/i, '')
        .trim()
    if (!normalized) return undefined
    if (/USDT$/i.test(normalized)) return normalized
    return `${normalized}USDT`
}

/**
 * 交易页 / 详情页顶栏展示用交易对文案
 * - spot: symbol.M/USDT
 * - cryptoSpot: symbol.M / USDT（数字货币现货，如 MSX.M / USDT）
 * - rwaContract: symbolUSDT
 * - cryptoContract: symbol（原样）
 */
export function getTradeHeaderDisplaySymbol(activeMode, symbol) {
    if (!symbol) return undefined

    if (activeMode === 'cryptoContract') {
        return String(symbol).trim() || undefined
    }

    if (activeMode === 'rwaContract') {
        return formatRwaContractDisplaySymbol(symbol)
    }

    if (activeMode === 'cryptoSpot') {
        const cryptoBase = normalizeRwaChartSymbol(symbol)
        return cryptoBase ? `${cryptoBase}.M / USDT` : undefined
    }

    const base = normalizeRwaChartSymbol(symbol)
    return base ? `${base}.M/USDT` : undefined
}
