import { useMemo } from 'react'

import { proportionalScale } from '@/utils/size-matters'

const ROW_HEIGHT = proportionalScale(18)
const PLACEHOLDER = ['--', '--', 0]

function computeBothSideLayout(bookHeight, fixedHeight) {
    if (!bookHeight) return { count: 5, rowHeight: ROW_HEIGHT }
    const available = Math.max(bookHeight - fixedHeight, 0)
    const count = Math.floor(available / (ROW_HEIGHT * 2))
    return {
        count,
        rowHeight: count > 0 ? available / (count * 2) : ROW_HEIGHT,
    }
}

function computeSingleSideLayout(bookHeight, fixedHeight) {
    if (!bookHeight) return { count: 10, rowHeight: ROW_HEIGHT }
    const available = Math.max(bookHeight - fixedHeight, 0)
    const count = Math.floor(available / ROW_HEIGHT)
    return {
        count,
        rowHeight: count > 0 ? available / count : ROW_HEIGHT,
    }
}

function formatAmount(amount) {
    const num = parseFloat(amount)
    if (isNaN(num)) return String(amount)
    if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(2)}B`
    if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`
    if (num >= 1_000) return `${(num / 1_000).toFixed(2)}K`
    return String(amount)
}

function formatPrice(price) {
    if (price === null || price === undefined || price === '') return '--'
    const num = Number(price)
    if (!Number.isFinite(num)) return '--'
    return String(price)
}

function enrichRows(rows, count, fromEnd = false) {
    const list = rows || []
    const sliced = fromEnd ? list.slice(Math.max(list.length - count, 0)) : list.slice(0, count)
    const maxAmount = sliced.reduce((max, [, amt]) => Math.max(max, parseFloat(amt) || 0), 0) || 1
    const enriched = sliced.map(([price, amount]) => [
        formatPrice(price),
        formatAmount(amount),
        (parseFloat(amount) || 0) / maxAmount,
    ])

    while (enriched.length < count) {
        if (fromEnd) enriched.unshift(PLACEHOLDER)
        else enriched.push(PLACEHOLDER)
    }

    return enriched
}

export function useContractOrderBookDisplay({
    asks,
    bids,
    height,
    headerHeight = 0,
    midHeight = 0,
    viewMode = 'both',
}) {
    const fixedHeight = headerHeight + (viewMode === 'both' ? midHeight : 0)
    const bothSideLayout = useMemo(
        () => computeBothSideLayout(height, fixedHeight),
        [height, fixedHeight],
    )
    const singleSideLayout = useMemo(
        () => computeSingleSideLayout(height, fixedHeight),
        [height, fixedHeight],
    )

    const askRowCount =
        viewMode === 'both'
            ? bothSideLayout.count
            : viewMode === 'sell'
              ? singleSideLayout.count
              : 0
    const bidRowCount =
        viewMode === 'both' ? bothSideLayout.count : viewMode === 'buy' ? singleSideLayout.count : 0
    const rowHeight = viewMode === 'both' ? bothSideLayout.rowHeight : singleSideLayout.rowHeight

    const visibleAsks = useMemo(() => enrichRows(asks, askRowCount, true), [asks, askRowCount])
    const visibleBids = useMemo(() => enrichRows(bids, bidRowCount), [bids, bidRowCount])

    return { visibleAsks, visibleBids, rowHeight }
}
