export const MAX_LATEST_TRADES = 50

/**
 * 把 REST / WS 成交条目归一成内部结构。id 一律当字符串（合约 id 可能为 B78901）。
 * side 非 buy/sell 时保留空串，UI 展示 --。
 */
function pickTradeId(raw) {
    const value = raw.id ?? raw.i ?? raw.tradeId ?? raw.trade_id
    if (value != null && value !== '') return String(value)
    return ''
}

function pickTradeTime(raw) {
    const candidates = [raw.T, raw.timestamp, raw.time, raw.ts, raw.t]
    for (const value of candidates) {
        const n = Number(value)
        // 成交时间是毫秒时间戳；过小的数更可能是成交 id 而不是时间
        if (Number.isFinite(n) && n > 1e11) return n
    }
    const fallback = Number(raw.t ?? raw.T)
    return Number.isFinite(fallback) ? fallback : 0
}

function pickTradeSide(raw) {
    const sideRaw = typeof raw.side === 'string' ? raw.side.trim().toLowerCase() : ''
    if (sideRaw === 'buy' || sideRaw === 'sell') return sideRaw
    if (raw.m === true || raw.m === 'true') return 'sell'
    if (raw.m === false || raw.m === 'false') return 'buy'
    return ''
}

export function normalizeTradeItem(raw) {
    if (!raw || typeof raw !== 'object') return null
    const p = raw.p ?? raw.price
    const q = raw.q ?? raw.qty ?? raw.quantity ?? raw.volume
    // HTTP 快照 / WS 增量共用：数量为 0（含 "0"、"0.00"）的成交不进列表
    if (Number(q) === 0) return null
    const t = pickTradeTime(raw)
    const id = pickTradeId(raw) || (t && p != null ? `${t}-${p}-${q ?? ''}` : '')
    if (!id) return null
    return {
        id,
        p: p != null ? String(p) : '',
        q: q != null ? String(q) : '',
        side: pickTradeSide(raw),
        t,
    }
}

/**
 * 按 id 去重合并：同 id 取较新 t；按 t 降序；超过 max 丢掉最老。
 */
export function mergeLatestTrades(existing, incoming, max = MAX_LATEST_TRADES) {
    const byId = new Map()
    const existingList = Array.isArray(existing) ? existing : []
    for (const item of existingList) {
        if (!item?.id) continue
        byId.set(String(item.id), item)
    }

    const incomingList = Array.isArray(incoming) ? incoming : incoming ? [incoming] : []
    for (const raw of incomingList) {
        const next = normalizeTradeItem(raw)
        if (!next) continue
        const prev = byId.get(next.id)
        if (!prev || next.t >= prev.t) {
            byId.set(next.id, next)
        }
    }

    return Array.from(byId.values())
        .sort((a, b) => b.t - a.t)
        .slice(0, max)
}

export function formatTradeTime(ts) {
    const d = new Date(ts)
    if (!Number.isFinite(d.getTime())) return '--'
    const hh = String(d.getHours()).padStart(2, '0')
    const mm = String(d.getMinutes()).padStart(2, '0')
    const ss = String(d.getSeconds()).padStart(2, '0')
    return `${hh}:${mm}:${ss}`
}

export function toLatestTradeRow(item) {
    return {
        id: item.id,
        time: formatTradeTime(item.t),
        side: item.side,
        price: item.p,
        quantity: item.q,
        ts: item.t,
    }
}
