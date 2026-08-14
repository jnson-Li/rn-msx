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
        key: 'cryptoSpot',
        labelKey: 'stonks_cryptocurrency',
        marketListTab: 'spot',
        marketCategory: 'crypto',
        defaultSymbol: 'MSX',
    },
]

export const DEFAULT_TRADE_MODE = TRADE_MODES[0]
export const EMPTY_TRADE_SYMBOL = ''

/** 数字货币现货缺省标的 */
export const CRYPTO_SPOT_FIXED_SYMBOL = 'MSX'

/** RWA 现货接口 `stockType` */
export const RWA_SPOT_STOCK_TYPE = 1
/** 数字货币现货接口 `stockType` */
export const CRYPTO_SPOT_STOCK_TYPE = 5
/** 不拼 `.M` 的现货 `stockType`：5 数字货币、8 */
export const SPOT_STOCK_TYPES_WITHOUT_DOT_M = [CRYPTO_SPOT_STOCK_TYPE, 8]

/** 交易页来源 → 现货委托/持仓 `stockType`；`all` 不传 */
export function getSpotStockTypeBySource(source) {
    if (source === 'crypto') return CRYPTO_SPOT_STOCK_TYPE
    if (source === 'spot') return RWA_SPOT_STOCK_TYPE
    return undefined
}

/** `stockType` 为 5 / 8 时走数字货币现货 K 线 */
export function isCryptoSpotChartStockType(stockType) {
    return SPOT_STOCK_TYPES_WITHOUT_DOT_M.includes(Number(stockType))
}

/** `stockType` 为 5 / 8 时展示 XXX / USDT，其它才拼 `.M` */
export function shouldAppendSpotHoldingDotM(stockType) {
    return !isCryptoSpotChartStockType(stockType)
}

/** 资产列表交易对左侧代码：USDT 原样；5/8 不加 `.M`；其它加 `.M` */
export function formatSpotHoldingPairBase(symbol, stockType) {
    const raw = String(symbol || '')
        .replace(/\.M$/i, '')
        .trim()
    if (!raw) return ''
    if (raw.toUpperCase() === 'USDT' || raw.toUpperCase() === 'USD') return raw
    if (!shouldAppendSpotHoldingDotM(stockType)) return raw
    return `${raw}.M`
}

export function getTradeModeConfig(mode) {
    return TRADE_MODES.find((item) => item.key === mode) || DEFAULT_TRADE_MODE
}

export function normalizeTradeModeSymbol(mode, rawSymbol) {
    const nextSymbol = String(rawSymbol || '').trim()

    if (!nextSymbol) return EMPTY_TRADE_SYMBOL
    if (mode === 'spot') return nextSymbol.replace(/\.M$/i, '')
    if (mode === 'cryptoSpot') return nextSymbol.replace(/(?:USDT|USDC)$/i, '').replace(/\.M$/i, '')

    return nextSymbol
}
