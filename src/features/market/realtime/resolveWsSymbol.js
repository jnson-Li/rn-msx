/** miniTicker 数据分仓：与 WS 通道对应 */
export const MINI_TICKER_MARKET = {
    SPOT: 'spot',
    FUTURES: 'futures',
}

/** RWA 现货 / 数字货币现货；接口 crypto / crypto_spot 单独看行数据 */
const SPOT_CATEGORY_HINTS = new Set(['rwa', 'spot', 'crypto_spot'])
const FUTURES_CATEGORY_HINTS = new Set(['crypto_futures', 'rwa_futures', 'futures'])
/** HTTP 现货 symbol 常带的计价货币后缀（与 WS `s` 基币对齐时去掉） */
const SPOT_QUOTE_SUFFIX_RE = /(?:USDT|USDC)$/i

function getItemBoardCategory(item) {
    return String(item?.category ?? item?.productType ?? '').trim()
}

/**
 * 列表/弹窗 item → 应读取的 miniTicker 分仓。
 *
 * 约定：
 * - product 1（RWA 现货）→ spot
 * - product 2（RWA 合约）→ futures
 * - product 5（数字货币现货）→ spot
 * - 接口 category crypto_spot → spot；crypto → futures（不特判 MSX）
 * - UI Tab crypto 且行上无接口 category 时 → futures（行情 crypto 列表行应自带 category/product）
 * - 搜索/热搜数字货币 hint=crypto_spot → spot
 * - product 3 + crypto_futures / 合约 Tab → futures
 *
 * @param {object} item
 * @param {string} [categoryHint] - 当前列表/弹窗分类（如 crypto、crypto_futures、all）
 * @returns {'spot'|'futures'}
 */
export function resolveMiniTickerMarket(item, categoryHint) {
    const product = Number(item?.product ?? item?.favoriteType ?? item?.type)
    const itemCategory = getItemBoardCategory(item)
    const hint = String(categoryHint || item?.marketCategoryKey || '').trim()

    if (product === 1) return MINI_TICKER_MARKET.SPOT
    if (product === 2) return MINI_TICKER_MARKET.FUTURES
    if (product === 5) return MINI_TICKER_MARKET.SPOT

    if (itemCategory === 'crypto_spot') return MINI_TICKER_MARKET.SPOT
    if (itemCategory === 'crypto') return MINI_TICKER_MARKET.FUTURES

    if (hint === 'crypto') return MINI_TICKER_MARKET.FUTURES
    if (SPOT_CATEGORY_HINTS.has(hint)) return MINI_TICKER_MARKET.SPOT
    if (FUTURES_CATEGORY_HINTS.has(hint)) return MINI_TICKER_MARKET.FUTURES

    return MINI_TICKER_MARKET.FUTURES
}

/** WS miniTicker 存储 key：大写，保留港股等形态（如 9992.HK）。 */
export function normalizeMiniTickerSymbol(symbol) {
    return String(symbol ?? '')
        .trim()
        .toUpperCase()
}

/** 去掉现货 HTTP symbol 尾部 USDT/USDC，对齐 WS miniTicker 的 s。 */
export function stripSpotQuoteSuffix(symbol) {
    const upper = normalizeMiniTickerSymbol(symbol)
    if (upper.length > 4 && SPOT_QUOTE_SUFFIX_RE.test(upper)) {
        return upper.slice(0, -4)
    }
    return upper
}

/** 去掉 RWA 合约 HTTP symbol 尾部 .M，对齐 futures miniTicker 的 s（如 NVDA.M → NVDA）。 */
export function stripRwaFuturesSymbolSuffix(symbol) {
    return normalizeMiniTickerSymbol(symbol).replace(/\.M$/i, '')
}

/**
 * 市场列表 item -> WS miniTicker 查询 key。
 * - spot 仓（crypto_spot、RWA 现货）：HTTP symbol 常带 USDT/USDC，WS `s` 为基币，去掉后缀且不再拼 quoteSymbol
 * - futures 仓 RWA 合约 product=2：仅去 .M（NVDA.M → NVDA），不拼 USDT
 * - futures 仓数字货币合约 product=3：基币拼 USDT（BTC → BTCUSDT）
 *
 * @param {object} item
 * @param {string} [categoryHint]
 */
export function resolveWsSymbol(item, categoryHint) {
    const raw = String(item?.symbol ?? '').trim()
    if (!raw) return ''

    if (resolveMiniTickerMarket(item, categoryHint) === MINI_TICKER_MARKET.SPOT) {
        return stripSpotQuoteSuffix(raw)
    }

    const product = Number(item?.product ?? item?.favoriteType ?? item?.type)
    let base = normalizeMiniTickerSymbol(raw)

    // RWA 合约：去 .M 即 WS key，不拼 USDT
    if (product === 2) {
        return stripRwaFuturesSymbolSuffix(base)
    }

    const quoteSymbol = String(item?.quoteSymbol || item?.sub_symbol || '')
        .replace('/', '')
        .trim()
    const quoteUpper = quoteSymbol.toUpperCase()

    if (quoteUpper) {
        if (base.endsWith(quoteUpper)) return base
        return `${base}${quoteUpper}`
    }

    if ((product === 3) && !SPOT_QUOTE_SUFFIX_RE.test(base)) {
        return `${base}USDT`
    }

    return base
}
