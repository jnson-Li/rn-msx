/**
 * 与行情列表 `MarketList` 在 `activeCategoryKey === 'crypto'` 下的左侧展示一致：
 * 去掉尾部 `USDT`（不区分大小写）后的标的代码。
 */
export function formatMarketCryptoSpotBaseSymbol(symbol: string | null | undefined): string {
    if (symbol == null || symbol === '') return ''
    return String(symbol).replace(/USDT$/i, '')
}
