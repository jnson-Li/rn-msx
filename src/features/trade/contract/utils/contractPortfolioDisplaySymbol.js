/**
 * 与 ContractInfoHeader 中合约展示字符串一致，用于列表项与当前页 displaySymbol 比对。
 */
export function getContractPortfolioDisplaySymbol(item) {
    if (!item) return ''
    return item.coType === 1 ? `${item.symbol || ''}USDT` : item.symbol || ''
}
