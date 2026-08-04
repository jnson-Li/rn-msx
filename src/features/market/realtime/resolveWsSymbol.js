/** miniTicker 数据分仓：与 WS 通道对应 */
export const MINI_TICKER_MARKET = {
    SPOT: 'spot',
    FUTURES: 'futures',
}

/** RWA 现货等；数字货币现货 crypto 单独分支（非 MSX 走 futures） */
const SPOT_CATEGORY_HINTS = new Set(['rwa', 'spot'])
const FUTURES_CATEGORY_HINTS = new Set(['crypto_futures', 'rwa_futures', 'futures'])
/** HTTP 现货 symbol 常带的计价货币后缀（与 WS `s` 基币对齐时去掉） */
const SPOT_QUOTE_SUFFIX_RE = /(?:USDT|USDC)$/i

/**
 * 是否为 MSX 代币（与行情跳转特判一致：去尾 USDT/USDC 后基币为 MSX）。
 * @param {string|null|undefined} symbol
 */
export function isMsxCryptoSpotSymbol(symbol) {
    return stripSpotQuoteSuffix(symbol) === 'MSX'
}

/**
 * 列表/弹窗 item → 应读取的 miniTicker 分仓。
 *
 * 约定：
 * - product 1（RWA 现货）→ spot
 * - product 2（RWA 合约）→ futures
 * - category crypto（数字货币现货）：MSX → spot；其它 → futures（合约 miniTicker，symbol 不剥后缀）
 * - product 3 + crypto_futures / 合约 Tab → futures
 * - 自选「全部」等无现货分类时，product 3 按合约（与列表永续标展示一致）
 *
 * @param {object} item
 * @param {string} [categoryHint] - 当前列表/弹窗分类（如 crypto、crypto_futures、all）
 * @returns {'spot'|'futures'}
 */
export function resolveMiniTickerMarket(item, categoryHint) {
    const product = Number(item?.product ?? item?.favoriteType ?? item?.type)
    const category = String(
        categoryHint || item?.marketCategoryKey || item?.category || '',
    ).trim()

    if (product === 1) return MINI_TICKER_MARKET.SPOT
    if (product === 2) return MINI_TICKER_MARKET.FUTURES

    // 数字货币现货：仅 MSX 读现货仓，其余读合约仓
    if (category === 'crypto') {
        return isMsxCryptoSpotSymbol(item?.symbol)
            ? MINI_TICKER_MARKET.SPOT
            : MINI_TICKER_MARKET.FUTURES
    }

    if (SPOT_CATEGORY_HINTS.has(category)) return MINI_TICKER_MARKET.SPOT
    if (FUTURES_CATEGORY_HINTS.has(category)) return MINI_TICKER_MARKET.FUTURES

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

/**
 * 市场列表 item -> WS miniTicker 查询 key。
 * - spot 仓（含 MSX 数字货币现货、RWA 现货）：HTTP symbol 常带 USDT/USDC，WS `s` 为基币，去掉后缀且不再拼 quoteSymbol
 * - futures 仓（含非 MSX 数字货币现货）：symbol 原样大写，不剥后缀；仍可按 quoteSymbol 拼接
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

    const quoteSymbol = String(item?.quoteSymbol ?? '').trim()
    if (quoteSymbol) {
        return `${raw}${quoteSymbol.replace('/', '')}`.toUpperCase()
    }

    return raw.toUpperCase()
}
