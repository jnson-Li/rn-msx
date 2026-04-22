export const TRADE_MODES = [
    {
        key: 'spot',
        label: 'RWA',
        defaultSymbol: 'TSLA',
    },
    {
        key: 'rwaContract',
        label: 'RWA合约',
        defaultSymbol: 'TSLA',
    },
    // {
    //     key: 'cryptoContract',
    //     label: '币币合约',
    //     defaultSymbol: 'BTCUSDT',
    // },
]

export const DEFAULT_TRADE_MODE = TRADE_MODES[0]

export function getTradeModeConfig(mode) {
    return TRADE_MODES.find((item) => item.key === mode) || DEFAULT_TRADE_MODE
}
