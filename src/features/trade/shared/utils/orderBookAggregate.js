// 由步进字符串推断小数位，例如 "0.0001" -> 4
export function stepDecimals(step) {
    const str = String(step ?? '')
    const dot = str.indexOf('.')
    return dot === -1 ? 0 : str.length - dot - 1
}

function trimAmount(value) {
    if (!Number.isFinite(value)) return '0'
    return String(Number(value.toFixed(4)))
}

/**
 * 按步进对单边盘口做价格聚合并求和数量；asks 向上取整、bids 向下取整。
 * 输出统一按价格降序，符合 ContractOrderBook 的展示预期。
 */
export function aggregateLevels(levels = [], step, side) {
    if (!Array.isArray(levels) || levels.length === 0) return []
    const stepNum = Number(step)
    if (!(stepNum > 0)) {
        return [...levels]
            .map(([price, amount]) => [String(price), String(amount)])
            .sort((a, b) => Number(b[0]) - Number(a[0]))
    }

    const decimals = stepDecimals(step)
    const buckets = new Map()

    levels.forEach((level) => {
        const price = Number(level?.[0])
        const amount = Number(level?.[1])
        if (!Number.isFinite(price) || !Number.isFinite(amount) || amount <= 0) return

        const units =
            side === 'ask' ? Math.ceil(price / stepNum - 1e-9) : Math.floor(price / stepNum + 1e-9)
        const bucketPrice = (units * stepNum).toFixed(decimals)
        buckets.set(bucketPrice, (buckets.get(bucketPrice) || 0) + amount)
    })

    return Array.from(buckets.entries())
        .map(([price, amount]) => [price, trimAmount(amount)])
        .sort((a, b) => Number(b[0]) - Number(a[0]))
}
