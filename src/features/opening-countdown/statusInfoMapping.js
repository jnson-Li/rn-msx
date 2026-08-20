import { stripSpotQuoteSuffix } from '@/features/market/realtime/resolveWsSymbol'
import { pickOpenStatus, pickOpenTime } from './openingFields'

/** status 接口 type：1 现货 / 2 合约 */
export const OPEN_STATUS_INFO_TYPE = {
    SPOT: 1,
    CONTRACT: 2,
}

/** status 接口 symbolType：1 美股 / 2 港股 / 3 数字货币合约 / 8 数字货币现货 */
export const OPEN_STATUS_INFO_SYMBOL_TYPE = {
    US: 1,
    HK: 2,
    CRYPTO: 3,
    CRYPTO_SPOT: 8,
}

/** 新接口 openStatus：1 已开盘 / 2 未开盘 */
export const OPEN_STATUS_INFO_OPENED = 1
export const OPEN_STATUS_INFO_CLOSED = 2

const SPOT_CATEGORIES = new Set(['rwa', 'crypto', 'spot'])
const FUTURES_CATEGORIES = new Set(['rwa_futures', 'crypto_futures', 'futures', 'contract'])

function normalizeRwaSymbolCode(symbol) {
    return String(symbol || '')
        .trim()
        .replace(/\.M$/i, '')
}

function normalizeCryptoContractSymbolCode(symbol) {
    return String(symbol || '').trim().toUpperCase()
}

function getItemProduct(item) {
    const product = Number(item?.product ?? item?.favoriteType ?? item?.type)
    return Number.isFinite(product) ? product : undefined
}

/**
 * 由主 Tab + 二级分类 + 行数据，生成 status 接口入参。
 * @returns {{ type: 1|2, symbolType: 1|3|8, symbolCode: string } | null}
 */
export function resolveStatusInfoRequestItem({ mainTab, category, item } = {}) {
    if (!item) return null

    const categoryKey = String(category || '').trim()
    const mainTabKey = String(mainTab || '').trim()
    const rawSymbol = String(item.symbol || '').trim()
    if (!rawSymbol) return null

    // 明确二级分类优先
    if (categoryKey === 'rwa') {
        return {
            type: OPEN_STATUS_INFO_TYPE.SPOT,
            symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.US,
            symbolCode: normalizeRwaSymbolCode(rawSymbol),
        }
    }
    if (categoryKey === 'crypto') {
        return {
            type: OPEN_STATUS_INFO_TYPE.SPOT,
            symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.CRYPTO_SPOT,
            symbolCode: stripSpotQuoteSuffix(rawSymbol),
        }
    }
    if (categoryKey === 'rwa_futures') {
        return {
            type: OPEN_STATUS_INFO_TYPE.CONTRACT,
            symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.US,
            symbolCode: normalizeRwaSymbolCode(rawSymbol),
        }
    }
    if (categoryKey === 'crypto_futures' || categoryKey === 'contract') {
        return {
            type: OPEN_STATUS_INFO_TYPE.CONTRACT,
            symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.CRYPTO,
            symbolCode: normalizeCryptoContractSymbolCode(rawSymbol),
        }
    }

    // 现货 / 合约主 Tab（二级未识别时）
    if (mainTabKey === 'spot' || SPOT_CATEGORIES.has(categoryKey)) {
        const product = getItemProduct(item)
        if (product === 5 || /USDT$|USDC$/i.test(rawSymbol)) {
            return {
                type: OPEN_STATUS_INFO_TYPE.SPOT,
                symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.CRYPTO_SPOT,
                symbolCode: stripSpotQuoteSuffix(rawSymbol),
            }
        }
        return {
            type: OPEN_STATUS_INFO_TYPE.SPOT,
            symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.US,
            symbolCode: normalizeRwaSymbolCode(rawSymbol),
        }
    }

    if (mainTabKey === 'futures' || FUTURES_CATEGORIES.has(categoryKey)) {
        const product = getItemProduct(item)
        if (product === 3 || /USDT$/i.test(rawSymbol)) {
            return {
                type: OPEN_STATUS_INFO_TYPE.CONTRACT,
                symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.CRYPTO,
                symbolCode: normalizeCryptoContractSymbolCode(rawSymbol),
            }
        }
        return {
            type: OPEN_STATUS_INFO_TYPE.CONTRACT,
            symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.US,
            symbolCode: normalizeRwaSymbolCode(rawSymbol),
        }
    }

    // 自选 all / 无分类：type 取 product；product===3 按 type=2
    const product = getItemProduct(item)
    if (product === 1) {
        return {
            type: OPEN_STATUS_INFO_TYPE.SPOT,
            symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.US,
            symbolCode: normalizeRwaSymbolCode(rawSymbol),
        }
    }
    if (product === 2) {
        return {
            type: OPEN_STATUS_INFO_TYPE.CONTRACT,
            symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.US,
            symbolCode: normalizeRwaSymbolCode(rawSymbol),
        }
    }
    if (product === 5) {
        return {
            type: OPEN_STATUS_INFO_TYPE.SPOT,
            symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.CRYPTO_SPOT,
            symbolCode: stripSpotQuoteSuffix(rawSymbol),
        }
    }
    if (product === 3) {
        return {
            type: OPEN_STATUS_INFO_TYPE.CONTRACT,
            symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.CRYPTO,
            symbolCode: normalizeCryptoContractSymbolCode(rawSymbol),
        }
    }

    return null
}

export function buildStatusInfoMatchKey({ type, symbolType, symbolCode }) {
    return `${Number(type)}:${Number(symbolType)}:${String(symbolCode || '')
        .trim()
        .toUpperCase()}`
}

/**
 * 列表 HTTP 首屏是否应展示倒计时。
 * open_status===1 → 不展示；仅当 ===2（未开盘）且有 open_time 才展示。
 */
export function shouldShowListOpeningCountdownFromHttp(item) {
    const status = pickOpenStatus(item)
    if (status === OPEN_STATUS_INFO_OPENED) return false
    if (status !== OPEN_STATUS_INFO_CLOSED) return false
    return pickOpenTime(item) != null
}

export function getListOpeningCountdownTarget(item) {
    return pickOpenTime(item)
}

/**
 * 搜索页 status 入参（与行情列表共用轮询，映射按 hot/all 规则）。
 * - hot：一律 RWA 现货 type=1 symbolType=1，symbol 去 .M
 * - all/rwa：type=1 symbolType=1，symbol 去 .M
 * - all/crypto：type=1 symbolType=8，symbol 原样
 * - all/contract：.M → RWA 合约 type=2 symbolType=1，symbol=去.M+sub_symbol；
 *   无 .M → 数字货币合约 type=2 symbolType=3，symbol=symbol+sub_symbol
 *
 * @param {{ scene?: 'hot'|'all', category?: string, item?: object }} params
 * @returns {{ type: 1|2, symbolType: 1|3|8, symbolCode: string } | null}
 */
export function resolveSearchStatusInfoRequestItem({ scene, category, item } = {}) {
    if (!item) return null

    const rawSymbol = String(item.symbol || '').trim()
    if (!rawSymbol) return null

    const subSymbol = String(item.sub_symbol ?? item.subSymbol ?? '').trim()
    const categoryKey = String(
        category || item.__searchCategory || item.__hotCategory || '',
    ).trim()

    if (scene === 'hot') {
        return {
            type: OPEN_STATUS_INFO_TYPE.SPOT,
            symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.US,
            symbolCode: normalizeRwaSymbolCode(rawSymbol),
        }
    }

    if (categoryKey === 'rwa') {
        return {
            type: OPEN_STATUS_INFO_TYPE.SPOT,
            symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.US,
            symbolCode: normalizeRwaSymbolCode(rawSymbol),
        }
    }

    if (categoryKey === 'crypto') {
        return {
            type: OPEN_STATUS_INFO_TYPE.SPOT,
            symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.CRYPTO_SPOT,
            symbolCode: rawSymbol,
        }
    }

    if (categoryKey === 'contract') {
        if (/\.M$/i.test(rawSymbol)) {
            return {
                type: OPEN_STATUS_INFO_TYPE.CONTRACT,
                symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.US,
                symbolCode: `${normalizeRwaSymbolCode(rawSymbol)}${subSymbol}`,
            }
        }
        return {
            type: OPEN_STATUS_INFO_TYPE.CONTRACT,
            symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.CRYPTO,
            symbolCode: `${rawSymbol}${subSymbol}`,
        }
    }

    return null
}

/**
 * 交易 / K 线详情：按 mode 生成 status 接口入参。
 * @param {'spot'|'cryptoSpot'|'rwaContract'|'cryptoContract'} mode
 * @param {string} symbol
 */
export function resolveStatusInfoByTradeMode(mode, symbol) {
    const rawSymbol = String(symbol || '').trim()
    if (!rawSymbol) return null

    switch (mode) {
        case 'spot':
            return {
                type: OPEN_STATUS_INFO_TYPE.SPOT,
                symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.US,
                symbolCode: normalizeRwaSymbolCode(rawSymbol),
            }
        case 'cryptoSpot':
            return {
                type: OPEN_STATUS_INFO_TYPE.SPOT,
                symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.CRYPTO_SPOT,
                symbolCode: stripSpotQuoteSuffix(rawSymbol),
            }
        case 'rwaContract':
            return {
                type: OPEN_STATUS_INFO_TYPE.CONTRACT,
                symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.US,
                symbolCode: normalizeRwaSymbolCode(rawSymbol),
            }
        case 'cryptoContract':
            return {
                type: OPEN_STATUS_INFO_TYPE.CONTRACT,
                symbolType: OPEN_STATUS_INFO_SYMBOL_TYPE.CRYPTO,
                symbolCode: normalizeCryptoContractSymbolCode(rawSymbol),
            }
        default:
            return null
    }
}
