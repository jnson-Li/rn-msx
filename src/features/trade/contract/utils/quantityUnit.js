export const CONTRACT_QUANTITY_DISPLAY_MODES = Object.freeze({
    USDT: 'USDT',
    NATIVE: 'NATIVE',
})

function toBaseSymbol(symbol) {
    return String(symbol ?? '')
        .trim()
        .replace(/USDT$/i, '')
        .replace(/\.M$/i, '')
}

export function getContractQuantityUnit(mode, symbol) {
    if (!symbol) return undefined

    if (mode === 'rwaContract') {
        return `${symbol}.M`
    }

    if (mode === 'cryptoContract') {
        return String(symbol).replace(/USDT$/, '')
    }

    return symbol
}

/**
 * 订单簿 / 最新成交数量单位。
 * RWA 现货与 RWA 合约展示 MRK.M；数字货币去掉 USDT 后缀。
 */
export function getOrderBookAmountUnit(source, symbol) {
    const base = toBaseSymbol(symbol)
    if (!base) return ''
    if (source === 'rwa' || source === 'rwaContract' || source === 'spot') {
        return `${base}.M`
    }
    return base
}

/**
 * 共享状态只存“显示模式”，具体单位按当前页面或每条持仓再派生。
 * 这样能避免把某个 symbol 的单位字符串残留到别的合约列表里。
 */
export function resolveContractQuantityDisplayUnit(quantityDisplayMode, mode, symbol) {
    if (quantityDisplayMode === CONTRACT_QUANTITY_DISPLAY_MODES.USDT) {
        return CONTRACT_QUANTITY_DISPLAY_MODES.USDT
    }

    return getContractQuantityUnit(mode, symbol) || CONTRACT_QUANTITY_DISPLAY_MODES.USDT
}

export function getContractQuantityDisplayModeFromUnit(unit) {
    return unit === CONTRACT_QUANTITY_DISPLAY_MODES.USDT
        ? CONTRACT_QUANTITY_DISPLAY_MODES.USDT
        : CONTRACT_QUANTITY_DISPLAY_MODES.NATIVE
}

/**
 * 当前委托「成交/委托数量」展示单位：与下单区数量单位选择一致；非 USDT 时按订单 coType 区分。
 */
export function getContractOrderRowQuantityUnit(quantityDisplayModeOrUnit, item) {
    if (!item) return 'USDT'
    if (quantityDisplayModeOrUnit === CONTRACT_QUANTITY_DISPLAY_MODES.USDT) return 'USDT'
    if (item.coType === 1) return `${item.symbol || ''}.M`
    if (item.coType === 3) return String(item.symbol || '').replace(/USDT$/, '')
    return item.symbol || '--'
}
