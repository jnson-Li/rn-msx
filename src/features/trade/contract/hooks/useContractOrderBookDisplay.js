import { useMemo } from 'react'

import { proportionalScale } from '@/utils/size-matters'

const HEADER_HEIGHT = proportionalScale(20)
const MID_PRICE_HEIGHT = proportionalScale(32)
// 对标组件里的 minHeight: scaleUp(18) + marginBottom: scaleUp(2)
const ROW_HEIGHT = proportionalScale(18) + proportionalScale(2)

function computeVisibleRowCount(height) {
    if (!height) return 5
    const available = Math.max(height - HEADER_HEIGHT - MID_PRICE_HEIGHT, ROW_HEIGHT * 2)
    return Math.max(1, Math.floor(available / (ROW_HEIGHT * 2)))
}

const PLACEHOLDER = ['--', '--', 0]

function enrichRows(rows, count, fromEnd) {
    const sliced = fromEnd ? rows.slice(Math.max(0, rows.length - count)) : rows.slice(0, count)
    const maxAmount = sliced.reduce((max, [, amt]) => Math.max(max, parseFloat(amt) || 0), 0) || 1
    const enriched = sliced.map(([price, amount]) => [price, amount, (parseFloat(amount) || 0) / maxAmount])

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
 *   asks / bids — [price, amount][] 原始挂单数组（已排序）
 *   height      — 组件高度（px），用于动态计算可见行数
 *
 * 输出:
 *   visibleAsks / visibleBids — [price, amount, depth][]
 *     depth 为 0~1，等于该行 amount / 可见行中最大 amount
 *     两侧行数始终相等
 */
export function useContractOrderBookDisplay({ asks, bids, height }) {
    const visibleRowCount = useMemo(() => computeVisibleRowCount(height), [height])

    const visibleAsks = useMemo(
        () => enrichRows(asks || [], visibleRowCount, true),
        [asks, visibleRowCount],
    )

    const visibleBids = useMemo(
        () => enrichRows(bids || [], visibleRowCount, false),
        [bids, visibleRowCount],
    )

    return { visibleAsks, visibleBids }
}
