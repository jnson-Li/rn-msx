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
