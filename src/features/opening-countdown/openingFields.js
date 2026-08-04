/**
 * 开盘字段读取。
 * WS/HTTP 正式字段为 open_status / open_time；camelCase 仅作兼容。
 * open_status：1 已开盘 / 2 未开盘（不再使用 0）。
 */

/** 已开盘 */
export const OPEN_STATUS_OPENED = 1
/** 未开盘 */
export const OPEN_STATUS_NOT_OPENED = 2

/**
 * 是否为显式开盘状态（1|2）。拒绝 null/''/0（Number(null)===0 不可当未开盘）。
 * @returns {value is 1|2}
 */
export function isExplicitOpenStatus(value) {
    if (value == null || value === '') return false
    const numeric = Number(value)
    return numeric === OPEN_STATUS_OPENED || numeric === OPEN_STATUS_NOT_OPENED
}

/**
 * @returns {1|2|undefined}
 */
export function normalizeOpenStatus(value) {
    if (!isExplicitOpenStatus(value)) return undefined
    return /** @type {1|2} */ (Number(value))
}

export function pickOpenStatus(source) {
    if (source == null || typeof source !== 'object') return undefined
    // 优先 snake_case，避免与旧 camelCase 并存时读到过期值
    return normalizeOpenStatus(source.open_status ?? source.openStatus)
}

export function pickOpenTime(source) {
    if (source == null || typeof source !== 'object') return undefined
    const raw = source.open_time ?? source.openTime ?? source.targetTimestamp
    return resolveOpenTime(raw)
}

export function resolveOpenTime(openTime) {
    if (openTime != null && typeof openTime === 'object') {
        return pickOpenTime(openTime)
    }
    const numeric = Number(openTime)
    if (!Number.isFinite(numeric) || numeric <= 0) return undefined
    return numeric
}

/**
 * 解析开盘状态：优先显式 1|2；否则用 openTime 与当前时间兜底。
 * 注意：门闸显隐请用 resolveOpeningFields / shouldShowOpeningCountdown，
 * 不要单独用「时间已到 → 1」来卸倒计时（到点后需等 HTTP 或 WS 报 open_status===1）。
 * @param {1|2|number|string|undefined|null} openStatus
 * @param {number|string|object|undefined|null} openTime
 * @param {number} [now]
 * @returns {1|2|undefined}
 */
export function resolveOpenStatus(openStatus, openTime, now = Date.now()) {
    const explicit = normalizeOpenStatus(openStatus)
    if (explicit != null) return explicit

    const ts = resolveOpenTime(openTime)
    if (ts == null) return undefined
    return ts > now ? OPEN_STATUS_NOT_OPENED : OPEN_STATUS_OPENED
}

/**
 * 从列表/详情 + 可选实时源合并开盘字段。
 *
 * 约定：
 * - 倒计时目标时间：live openTime ?? http openTime
 * - 显式状态：有 WS open_status 时以 WS 为准；否则用 HTTP
 * - hasLiveOpenStatus：本标的是否已收到过 WS 开盘状态（显隐上任一端 ===1 即可卸）
 */
export function resolveOpeningFields(source, liveSource) {
    const httpStatus = pickOpenStatus(source)
    const httpTime = pickOpenTime(source)
    const liveStatus = pickOpenStatus(liveSource)
    const liveTime = pickOpenTime(liveSource)

    const openTime = liveTime ?? httpTime
    const hasLiveOpenStatus = liveStatus === OPEN_STATUS_OPENED || liveStatus === OPEN_STATUS_NOT_OPENED
    const openStatus = hasLiveOpenStatus ? liveStatus : httpStatus

    return {
        openStatus,
        openTime,
        httpOpenStatus: httpStatus,
        liveOpenStatus: liveStatus,
        hasLiveOpenStatus,
    }
}

/**
 * 从交易页 / K 线页各自的 WS 行情对象构造倒计时 liveSource。
 * （列表仍用 miniTicker；此处用于 @ticker / 老 quote 等页面流）
 */
export function buildCountdownLiveSource(...sources) {
    let openStatus
    let openTime
    let lastPrice

    for (const source of sources) {
        if (source == null || typeof source !== 'object') continue

        if (openStatus == null) {
            openStatus =
                pickOpenStatus(source) ??
                pickOpenStatus(source.raw) ??
                pickOpenStatus(source.raw?.data) ??
                pickOpenStatus(source.raw?.result) ??
                pickOpenStatus(source.result) ??
                pickOpenStatus(source.data)
        }
        if (openTime == null) {
            openTime =
                pickOpenTime(source) ??
                pickOpenTime(source.raw) ??
                pickOpenTime(source.raw?.data) ??
                pickOpenTime(source.raw?.result) ??
                pickOpenTime(source.result) ??
                pickOpenTime(source.data)
        }
        if (lastPrice == null || lastPrice === '') {
            const candidate =
                source.latestPrice ??
                source.lastPrice ??
                source.price ??
                source.c ??
                source.close
            if (candidate != null && candidate !== '') lastPrice = candidate
        }
    }

    if (openStatus == null && openTime == null && (lastPrice == null || lastPrice === '')) {
        return undefined
    }

    const live = {}
    if (openStatus === OPEN_STATUS_OPENED || openStatus === OPEN_STATUS_NOT_OPENED) {
        live.openStatus = openStatus
        live.open_status = openStatus
    }
    if (openTime != null) {
        live.openTime = openTime
        live.open_time = openTime
    }
    if (lastPrice != null && lastPrice !== '') {
        live.lastPrice = lastPrice
        live.price = lastPrice
        live.c = lastPrice
    }
    return live
}
