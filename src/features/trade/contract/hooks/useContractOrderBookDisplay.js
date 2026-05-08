import { useMemo } from 'react'

import { proportionalScale } from '@/utils/size-matters'

// 只保留行高（间距类，proportionalScale 准确）
const ROW_HEIGHT = proportionalScale(18) + proportionalScale(2)

function computeVisibleRowCount(bookHeight, fixedHeight) {
    if (!bookHeight) return 5
    const available = Math.max(bookHeight - fixedHeight, ROW_HEIGHT * 2)
    return Math.max(1, Math.floor(available / (ROW_HEIGHT * 2)))
}

function computeSingleSideRowCount(bookHeight, fixedHeight) {
    if (!bookHeight) return 10
    const available = Math.max(bookHeight - fixedHeight, ROW_HEIGHT)
    return Math.max(1, Math.floor(available / ROW_HEIGHT))
}

const PLACEHOLDER = ['--', '--', 0]

function enrichRows(rows, count, fromEnd) {
    const sliced = fromEnd ? rows.slice(Math.max(0, rows.length - count)) : rows.slice(0, count)
    const maxAmount = sliced.reduce((max, [, amt]) => Math.max(max, parseFloat(amt) || 0), 0) || 1
    const enriched = sliced.map(([price, amount]) => [
        price,
        amount,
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
    const visibleBothSideRowCount = useMemo(
        () => computeVisibleRowCount(height, fixedHeight),
        [height, fixedHeight],
    )
    const visibleSingleSideRowCount = useMemo(
        () => computeSingleSideRowCount(height, fixedHeight),
        [height, fixedHeight],
    )

    const askRowCount =
        viewMode === 'both' ? visibleBothSideRowCount : viewMode === 'sell' ? visibleSingleSideRowCount : 0
    const bidRowCount =
        viewMode === 'both' ? visibleBothSideRowCount : viewMode === 'buy' ? visibleSingleSideRowCount : 0

    const visibleAsks = useMemo(
        () => enrichRows(asks || [], askRowCount, true),
        [asks, askRowCount],
    )

    const visibleBids = useMemo(
        () => enrichRows(bids || [], bidRowCount, false),
        [bids, bidRowCount],
    )

    return { visibleAsks, visibleBids }
}
