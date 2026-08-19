import { CRYPTO_SPOT_PRODUCT } from '@/utils/marketCryptoSpotSymbol'

/**
 * 搜索 / 热搜接全局 miniTicker 的字段归一。
 *
 * - crypto → 现货仓（剥 USDT/USDC）
 * - contract → futures
 * - rwa → spot
 * - m_point / notice 不接行情
 */

export const SEARCH_TRADING_CATEGORIES = new Set(['rwa', 'crypto', 'contract'])

/**
 * 搜索分区 → miniTicker categoryHint
 * @param {string} category
 */
export function resolveSearchMiniTickerCategoryHint(category) {
    if (category === 'crypto') return 'crypto_spot'
    if (category === 'contract') return 'crypto_futures'
    if (category === 'rwa') return 'rwa'
    if (category === 'crypto_futures' || category === 'rwa_futures') return category
    return ''
}

/**
 * 搜索分区默认 product（接口常不带 product）
 * @param {string} category
 * @param {object} [item]
 */
export function resolveSearchProduct(category, item) {
    // 搜索「数字货币」分区即现货，不沿用接口可能带回的 product=3（合约）
    if (category === 'crypto') return CRYPTO_SPOT_PRODUCT

    const fromItem = Number(item?.product ?? item?.favoriteType ?? item?.type)
    if (Number.isFinite(fromItem) && fromItem > 0) return fromItem

    if (category === 'rwa') return 1
    if (category === 'contract') {
        const isRwaContract =
            item?.type == 1 || item?.coType == 1 || /\.M$/i.test(String(item?.symbol ?? ''))
        return isRwaContract ? 2 : 3
    }
    return undefined
}

/**
 * 供 useMiniTickerQuoteMap 使用的行 key（区分同名现货/合约）
 * @param {object} item
 * @param {number} [_index]
 */
export function getSearchMiniTickerItemKey(item, _index = 0) {
    const category = String(item?.__searchCategory ?? '')
    const product = resolveSearchProduct(category, item) ?? ''
    const symbol = String(item?.symbol ?? '')
    return `${category}:${symbol}:${product}`
}

/**
 * 搜索数字货币合约计价货币：BTC + USDT → BTCUSDT。
 */
function resolveSearchCryptoContractQuoteSymbol(item) {
    const raw = String(item?.symbol ?? '')
        .trim()
        .toUpperCase()
    const quote = String(item?.quoteSymbol || item?.sub_symbol || 'USDT')
        .replace('/', '')
        .trim()
        .toUpperCase()
    if (!quote) return undefined
    if (raw.endsWith(quote)) return undefined
    return quote
}

/**
 * 投影用 item：补 product / marketCategoryKey。
 * 现货仓清掉 quoteSymbol；RWA 合约 product=2 也不拼 USDT；仅数字货币合约 product=3 补 quoteSymbol。
 * @param {object} item
 * @param {string} category - rwa | crypto | contract
 */
export function normalizeSearchMiniTickerItem(item, category) {
    if (!item || !SEARCH_TRADING_CATEGORIES.has(category)) return null

    const product = resolveSearchProduct(category, item)

    const marketCategoryKey = resolveSearchMiniTickerCategoryHint(category)
    const isSpotSearch = category === 'crypto' || category === 'rwa'
    const quoteSymbol = isSpotSearch || product === 2
        ? undefined
        : product === 3
          ? resolveSearchCryptoContractQuoteSymbol(item)
          : item?.quoteSymbol

    return {
        ...item,
        product,
        __searchCategory: category,
        marketCategoryKey,
        quoteSymbol,
    }
}

/**
 * @param {object[]} list
 * @param {string} category
 */
export function normalizeSearchMiniTickerList(list, category) {
    if (!Array.isArray(list) || list.length === 0) return []
    const result = []
    for (let i = 0; i < list.length; i += 1) {
        const normalized = normalizeSearchMiniTickerItem(list[i], category)
        if (normalized) result.push(normalized)
    }
    return result
}

/**
 * 热搜：按 product / __hotCategory 推断分区
 * @param {object} item
 */
export function resolveHotSearchCategory(item) {
    if (item?.__hotCategory === 'crypto') return 'crypto'
    if (item?.__searchCategory && SEARCH_TRADING_CATEGORIES.has(item.__searchCategory)) {
        return item.__searchCategory
    }

    const product = Number(item?.product ?? item?.favoriteType ?? item?.type)
    if (product === 1 || /\.M$/i.test(String(item?.symbol ?? ''))) return 'rwa'
    if (product === 2) return 'contract'
    if (product === 3) {
        // 热搜默认当现货数字货币；带永续语义的再走合约仓
        if (item?.__hotCategory === 'contract') return 'contract'
        return 'crypto'
    }
    return 'crypto'
}
