/**
 * 最新成交价是否为有效行情数据。
 * 约定：非空且 Number > 0。
 * - 现货 WS：result.c
 * - 合约 WS：data.lastPrice
 * - 列表 miniTicker：close / c
 */
export function hasValidLastPrice(value) {
    if (value == null || value === '') return false
    const numeric = Number(value)
    return Number.isFinite(numeric) && numeric > 0
}

export default hasValidLastPrice
