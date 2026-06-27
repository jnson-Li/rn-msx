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
    {
        // 数字货币现货：目前仅支持 MSX，展示 spot-details 内容
        key: 'cryptoSpot',
        labelKey: 'stonks_cryptocurrency',
        marketListTab: 'spot',
        marketCategory: 'crypto',
        defaultSymbol: 'MSX',
        // 固定交易对：该模式永远只交易 MSX，不受市场列表默认值/缓存影响
        fixedSymbol: 'MSX',
    },
]

export const DEFAULT_TRADE_MODE = TRADE_MODES[0]
export const EMPTY_TRADE_SYMBOL = ''

/** 数字货币现货当前唯一可交易标的 */
export const CRYPTO_SPOT_FIXED_SYMBOL = 'MSX'

export function getTradeModeConfig(mode) {
    return TRADE_MODES.find((item) => item.key === mode) || DEFAULT_TRADE_MODE
}

export function normalizeTradeModeSymbol(mode, rawSymbol) {
    const nextSymbol = String(rawSymbol || '').trim()

    if (!nextSymbol) return EMPTY_TRADE_SYMBOL
    if (mode === 'spot' || mode === 'cryptoSpot') return nextSymbol.replace(/\.M$/i, '')

    return nextSymbol
}
