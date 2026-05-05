export const TRADE_MODES = [
    {
        key: 'spot',
        labelKey: 'market_category_rwa',
        defaultSymbol: 'TSLA',
    },
    {
        key: 'rwaContract',
        labelKey: 'market_category_rwa_futures',
        defaultSymbol: 'TSLA',
    },
    {
        key: 'cryptoContract',
        labelKey: 'market_category_crypto_futures',
        defaultSymbol: 'BTCUSDT',
    },
]

export const DEFAULT_TRADE_MODE = TRADE_MODES[0]

export function getTradeModeConfig(mode) {
    return TRADE_MODES.find((item) => item.key === mode) || DEFAULT_TRADE_MODE
}
