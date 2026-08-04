/**
 * 搜索 / 热搜接全局 miniTicker 的字段归一。
 *
 * 约定（与现货/合约 miniTickerArr 实测一致）：
 * - 查询 key 由 resolveWsSymbol 决定：非 MSX 的 crypto 原样大写不剥后缀；MSX 剥 USDT/USDC
 * - crypto → 非 MSX 读 futures，MSX 读 spot（categoryHint: crypto）
 * - contract → futures（categoryHint: crypto_futures）
 * - rwa → spot（categoryHint: rwa）
 * - m_point / notice 不接行情
 */

export const SEARCH_TRADING_CATEGORIES = new Set(['rwa', 'crypto', 'contract'])

/**
 * 搜索分区 → miniTicker categoryHint
 * @param {string} category
 */
export function resolveSearchMiniTickerCategoryHint(category) {
    if (category === 'crypto') return 'crypto'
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
    const fromItem = Number(item?.product ?? item?.favoriteType ?? item?.type)
    if (Number.isFinite(fromItem) && fromItem > 0) return fromItem

    if (category === 'rwa') return 1
    if (category === 'contract') {
        const isRwaContract =
            item?.type == 1 || item?.coType == 1 || /\.M$/i.test(String(item?.symbol ?? ''))
        return isRwaContract ? 2 : 3
    }
    if (category === 'crypto') return 3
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
 * 投影用 item：补 product / marketCategoryKey，并去掉 quoteSymbol，避免拼出 MSX1USDT。
 * @param {object} item
 * @param {string} category - rwa | crypto | contract
 */
export function normalizeSearchMiniTickerItem(item, category) {
    if (!item || !SEARCH_TRADING_CATEGORIES.has(category)) return null

    const product = resolveSearchProduct(category, item)
    const marketCategoryKey = resolveSearchMiniTickerCategoryHint(category)

    return {
        ...item,
        product,
        __searchCategory: category,
        marketCategoryKey,
        // 搜索/热搜 miniTicker 的 s 与 symbol 一致，禁止用 quoteSymbol 拼接计价货币
        quoteSymbol: undefined,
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
