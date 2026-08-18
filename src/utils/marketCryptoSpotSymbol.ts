/** 数字货币现货 product，与 market_board `product=5` 一致 */
export const CRYPTO_SPOT_PRODUCT = 5

/**
 * 与行情列表 `MarketList` 在 `activeCategoryKey === 'crypto'` 下的左侧展示一致：
 * 去掉尾部 `USDT` / `USDC`（不区分大小写）后的标的代码。
 */
export function formatMarketCryptoSpotBaseSymbol(symbol: string | null | undefined): string {
    if (symbol == null || symbol === '') return ''
    return String(symbol).replace(/(?:USDT|USDC)$/i, '')
}

/**
 * 仅用于现货 profile 接口 path：去尾部 USDT/USDC 后统一拼 USDT。
 * 例：MSX → MSXUSDT，BTCUSDT → BTCUSDT，XXXUSDC → XXXUSDT。
 */
export function toCryptoSpotProfileSymbol(symbol: string | null | undefined): string {
    const raw = String(symbol || '').trim()
    if (!raw) return ''
    const base = formatMarketCryptoSpotBaseSymbol(raw)
    return base ? `${base}USDT` : ''
}
