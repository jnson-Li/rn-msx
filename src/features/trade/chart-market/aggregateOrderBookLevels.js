function stepDecimals(step) {
    const str = String(step ?? '')
    const dot = str.indexOf('.')
    return dot === -1 ? 0 : str.length - dot - 1
}

function trimAmount(value) {
    if (!Number.isFinite(value)) return '0'
    return String(Number(value.toFixed(4)))
}

function normalizeLevels(levels = [], direction = 'desc') {
    const sorted = (Array.isArray(levels) ? levels : [])
        .map((level) => {
            const price = level?.[0]
            const amount = level?.[1]
            if (price == null || amount == null) return null
            return [String(price), String(amount)]
        })
        .filter(Boolean)
        .sort((a, b) => Number(b[0]) - Number(a[0]))

    if (direction === 'asc') {
        return sorted.sort((a, b) => Number(a[0]) - Number(b[0]))
    }
    return sorted
}

// 按步进对单边盘口做价格聚合并求和数量；asks 向上取整、bids 向下取整。
// 输出按价格降序，与交易页 MsxSpotOrderBook 一致。
function aggregateLevels(levels = [], step, side) {
    if (!Array.isArray(levels) || levels.length === 0) return []
    const stepNum = Number(step)
    if (!(stepNum > 0)) {
        return normalizeLevels(levels, 'desc')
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

/**
 * 转成 ChartOrderBook 双栏展示：卖盘价低（最优）在前，买盘价高（最优）在前。
 */
export function toChartOrderBookLevels({
    asks = [],
    bids = [],
    selectedStep = null,
    serverAggregated = false,
}) {
    const nextAsks = serverAggregated
        ? normalizeLevels(asks, 'asc')
        : [...aggregateLevels(asks, selectedStep, 'ask')].sort((a, b) => Number(a[0]) - Number(b[0]))
    const nextBids = serverAggregated
        ? normalizeLevels(bids, 'desc')
        : aggregateLevels(bids, selectedStep, 'bid')

    return {
        asks: nextAsks,
        bids: nextBids,
    }
}
