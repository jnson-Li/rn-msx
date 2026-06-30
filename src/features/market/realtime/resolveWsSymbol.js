/** WS miniTicker 存储 key：大写，保留港股等形态（如 9992.HK）。 */
export function normalizeMiniTickerSymbol(symbol) {
    return String(symbol ?? '').trim().toUpperCase()
}

/**
 * 市场列表 item -> WS miniTicker 查询 key。
 * 接口 list 的 symbol 不带 .M；现货类通过 quoteSymbol 拼接。
 */
export function resolveWsSymbol(item) {
    const raw = String(item?.symbol ?? '').trim()
    if (!raw) return ''

    const quoteSymbol = String(item?.quoteSymbol ?? '').trim()
    if (quoteSymbol) {
        return `${raw}${quoteSymbol.replace('/', '')}`.toUpperCase()
    }

    return raw.toUpperCase()
}
