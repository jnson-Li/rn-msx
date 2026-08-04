import { pickOpeningRouteParams } from '@/features/opening-countdown'

const CONTRACT_DETAIL_MODES = new Set(['rwaContract', 'cryptoContract'])

const normalizeModeValue = (value) => String(value || '').trim()

// 列表、持仓、收藏等来源对品种类型字段命名不一致，这里统一兜成一个 productType。
const getProductType = (input = {}) =>
    Number(input.product ?? input.coType ?? input.favoriteType ?? input.type)

// 详情页模式判断优先级：
// 1. 显式传入的 mode/selectionMode
// 2. 数据本身的 product/coType/type
// 3. 列表分类 marketCategoryKey
// 4. 最后才退回到 symbol 形态判断
export function resolveContractDetailsMode(input = {}) {
    const explicitMode = normalizeModeValue(input.mode ?? input.selectionMode)
    if (CONTRACT_DETAIL_MODES.has(explicitMode)) return explicitMode
    if (explicitMode === 'cryptoSpot') return 'cryptoContract'

    const productType = getProductType(input)
    if (productType === 1 || productType === 2) return 'rwaContract'
    if (productType === 3) return 'cryptoContract'

    const marketCategoryKey = normalizeModeValue(input.marketCategoryKey)
    if (marketCategoryKey === 'crypto' || marketCategoryKey === 'crypto_futures') {
        return 'cryptoContract'
    }
    if (marketCategoryKey === 'rwa' || marketCategoryKey === 'rwa_futures') {
        return 'rwaContract'
    }

    const symbol = String(input.symbol || '').trim()
    // 1. 完整交易对：BTCUSDT
    if (/USDT$/i.test(symbol)) return 'cryptoContract'
    // 2. RWA 股票合约：AAPL.M
    if (/\.M$/i.test(symbol)) return 'rwaContract'
    // 3. 搜索等来源：symbol=BTC + sub_symbol=USDT
    const quoteSymbol = String(input.sub_symbol || '').trim()
    if (quoteSymbol) return 'cryptoContract'

    return 'rwaContract'
}

// 不同入口对 symbol 的格式也不一致：
// - RWA 详情统一使用基础 symbol，例如 TSLA，而不是 TSLA.M / TSLAUSDT
// - Crypto 合约统一使用完整交易对，例如 BTCUSDT
export function normalizeContractDetailsSymbol(input = {}, mode) {
    const rawSymbol = String(input.symbol || '').trim()
    if (!rawSymbol) return ''

    if (mode === 'rwaContract') {
        return rawSymbol.replace(/\.M$/i, '').replace(/USDT$/i, '')
    }

    const quoteSymbol = String(input.sub_symbol || '').trim()
    if (quoteSymbol && !/USDT$/i.test(rawSymbol)) {
        return `${rawSymbol}${quoteSymbol}`
    }

    return rawSymbol
}

// 统一生成 ContractDetails 路由参数，保证至少带上稳定的 symbol + mode。
// 开盘字段一并带上（含列表门闸伪造的已开盘），避免详情首屏闪倒计时。
export function buildContractDetailsRouteParams(input = {}) {
    const mode = resolveContractDetailsMode(input)
    const symbol = normalizeContractDetailsSymbol(input, mode)
    const openingParams = pickOpeningRouteParams(input)
    const params = { symbol, mode, ...openingParams }
    const marketCategoryKey = normalizeModeValue(input.marketCategoryKey)

    // crypto 现货列表会借用同一个详情页，但只有在最终仍是 cryptoContract 时才保留该标记，
    // 避免把 RWA 数据误带成 crypto 布局。
    if (marketCategoryKey === 'crypto') {
        if (mode === 'cryptoContract') {
            params.marketCategoryKey = marketCategoryKey
        }
        return params
    }

    if (marketCategoryKey) {
        params.marketCategoryKey = marketCategoryKey
    }

    return params
}
