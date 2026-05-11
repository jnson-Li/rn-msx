import { useMemo } from 'react'

import { proportionalScale } from '@/utils/size-matters'

const ROW_HEIGHT = proportionalScale(18)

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

const PLACEHOLDER = ['--', '--', 0]

function formatAmount(amount) {
    const num = parseFloat(amount)
    if (isNaN(num)) return String(amount)
    if (num >= 10000) return (num / 1000).toFixed(2) + 'k'
    return String(amount)
}

function enrichRows(rows, count, fromEnd) {
    // asks(fromEnd=true): 取升序排列中价格最低的 count 档（最近中间价），倒序显示使最低价在底部
    const sliced = fromEnd ? rows.slice(0, count).reverse() : rows.slice(0, count)
    const maxAmount = sliced.reduce((max, [, amt]) => Math.max(max, parseFloat(amt) || 0), 0) || 1
    const enriched = sliced.map(([price, amount]) => [
        price,
        formatAmount(amount),
        (parseFloat(amount) || 0) / maxAmount,
    ])

    while (enriched.length < count) {
        if (fromEnd) enriched.unshift(PLACEHOLDER)
        else enriched.push(PLACEHOLDER)
    }

    return enriched
}

/**
 * 将原始 asks/bids 数据转换为带 depth 比例的可见行列表。
 *
 * 输入:
 *   asks / bids   — [price, amount][] 原始挂单数组（已排序）
 *   height        — 组件可用高度（已减去底部栏）
 *   headerHeight  — header 实际渲染高度（onLayout 测量）
 *   midHeight     — 中间价区域实际渲染高度（onLayout 测量）
 *
 * 输出:
 *   visibleAsks / visibleBids — [price, amount, depth][]
 */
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

    // console.log('asks', asks, 'asks', bids)

    const askRowCount =
        viewMode === 'both'
            ? bothSideLayout.count
            : viewMode === 'sell'
              ? singleSideLayout.count
              : 0
    const bidRowCount =
        viewMode === 'both' ? bothSideLayout.count : viewMode === 'buy' ? singleSideLayout.count : 0
    const rowHeight = viewMode === 'both' ? bothSideLayout.rowHeight : singleSideLayout.rowHeight

    const visibleAsks = useMemo(
        () => enrichRows(asks || [], askRowCount, true),
        [asks, askRowCount],
    )

    const visibleBids = useMemo(
        () => enrichRows(bids || [], bidRowCount, false),
        [bids, bidRowCount],
    )

    return { visibleAsks, visibleBids, rowHeight }
}
