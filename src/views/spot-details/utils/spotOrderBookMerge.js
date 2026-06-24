/**
 * MSX 现货订单簿合并工具。
 * 推送为增量更新（order_book_update），带首次更新ID(U)/末次更新ID(u)，
 * 数量为 0 表示该价位被移除。合并基于全精度原始价位，展示时再按步长聚合。
 */

export function createEmptyBook() {
    return {
        asks: new Map(), // price(string) -> amount(string)
        bids: new Map(),
        lastUpdateId: null,
    }
}

function applySide(map, levels) {
    if (!Array.isArray(levels)) return
    levels.forEach((level) => {
        if (!Array.isArray(level) || level.length < 2) return
        const price = String(level[0])
        const amount = level[1]
        if (Number(amount) > 0) {
            map.set(price, String(amount))
        } else {
            map.delete(price)
        }
    })
}

export function applySnapshot(book, snapshot) {
    book.asks.clear()
    book.bids.clear()
    applySide(book.asks, snapshot?.asks || snapshot?.a)
    applySide(book.bids, snapshot?.bids || snapshot?.b)
    const id = Number(snapshot?.id ?? snapshot?.lastUpdateId ?? snapshot?.u)
    book.lastUpdateId = Number.isFinite(id) ? id : null
}

/**
 * 应用一条增量更新。
 * @returns {'applied' | 'skip' | 'resync'}
 *  - applied：已合并
 *  - skip：陈旧消息（u <= lastUpdateId），忽略
 *  - resync：序列出现缺口或尚无快照，需要重新拉取快照
 */
export function applyDiff(book, diff) {
    if (!Number.isFinite(book.lastUpdateId)) return 'resync'

    const U = Number(diff?.U)
    const u = Number(diff?.u)

    // 没有序列号时退化为直接合并（部分场景服务端可能不带 U/u）
    if (!Number.isFinite(U) || !Number.isFinite(u)) {
        applySide(book.asks, diff?.a)
        applySide(book.bids, diff?.b)
        return 'applied'
    }

    if (u <= book.lastUpdateId) return 'skip'
    if (U > book.lastUpdateId + 1) return 'resync'

    applySide(book.asks, diff?.a)
    applySide(book.bids, diff?.b)
    book.lastUpdateId = u
    return 'applied'
}

/**
 * 转为展示用数组。
 * asks/bids 统一按价格从高到低排序（与合约订单簿展示一致：卖在上、买在下）。
 */
export function toSortedArrays(book) {
    const asks = Array.from(book.asks.entries())
        .map(([price, amount]) => [price, amount])
        .sort((a, b) => Number(b[0]) - Number(a[0]))
    const bids = Array.from(book.bids.entries())
        .map(([price, amount]) => [price, amount])
        .sort((a, b) => Number(b[0]) - Number(a[0]))
    return { asks, bids }
}
