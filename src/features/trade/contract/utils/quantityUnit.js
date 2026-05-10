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
 * 当前委托「成交/委托数量」展示单位：与下单区数量单位选择一致；非 USDT 时按订单 coType 区分。
 */
export function getContractOrderRowQuantityUnit(orderFormQuantityUnit, item) {
    if (!item) return 'USDT'
    if (orderFormQuantityUnit === 'USDT') return 'USDT'
    if (item.coType === 1) return `${item.symbol || ''}.M`
    if (item.coType === 3) return String(item.symbol || '').replace(/USDT$/, '')
    return item.symbol || '--'
}
