export const TRADE_MODES = [
    {
        key: 'spot',
        labelKey: 'market_category_rwa',
        marketListTab: 'spot',
        marketCategory: 'rwa',
    },
    {
        key: 'rwaContract',
        labelKey: 'market_category_rwa_futures',
        marketListTab: 'futures',
        marketCategory: 'rwa_futures',
    },
    {
        key: 'cryptoContract',
        labelKey: 'market_category_crypto_futures',
        marketListTab: 'futures',
        marketCategory: 'crypto_futures',
    },
]

export const DEFAULT_TRADE_MODE = TRADE_MODES[0]
export const EMPTY_TRADE_SYMBOL = ''

export function getTradeModeConfig(mode) {
    return TRADE_MODES.find((item) => item.key === mode) || DEFAULT_TRADE_MODE
}

export function normalizeTradeModeSymbol(mode, rawSymbol) {
    const nextSymbol = String(rawSymbol || '').trim()

    if (!nextSymbol) return EMPTY_TRADE_SYMBOL
    if (mode === 'spot') return nextSymbol.replace(/\.M$/i, '')

    return nextSymbol
}
