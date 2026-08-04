import { OPEN_STATUS_NOT_OPENED, OPEN_STATUS_OPENED, resolveOpenTime } from './openingFields'

/**
 * 开盘倒计时显隐纯规则（HTTP 首屏 → WS 可接管；任一端 open_status===1 即卸载）。
 *
 * - live===1 或 http===1 → 不展示（卸载）
 * - 否则 live===2 或 http===2 → 展示（含 openTime 已过，停在 00:00:00）
 * - 无显式 status：有 openTime 则展示等开盘信号；无 openTime 不挡
 *
 * 不再使用白名单旁路、有效价、3 分钟 hold。
 *
 * @param {object} params
 * @param {1|2|number|string|undefined|null} [params.openStatus] 合并后的显式状态
 * @param {number|string|undefined|null} [params.openTime]
 * @param {1|2|undefined|null} [params.httpOpenStatus]
 * @param {1|2|undefined|null} [params.liveOpenStatus]
 * @param {boolean} [params.hasLiveOpenStatus]
 * @param {number} [params.now]
 */
export function shouldShowOpeningCountdown({
    openStatus,
    openTime,
    httpOpenStatus,
    liveOpenStatus,
    hasLiveOpenStatus = false,
    now = Date.now(),
} = {}) {
    const live = hasLiveOpenStatus ? Number(liveOpenStatus ?? openStatus) : NaN
    const http =
        httpOpenStatus != null && httpOpenStatus !== ''
            ? Number(httpOpenStatus)
            : openStatus != null && openStatus !== ''
              ? Number(openStatus)
              : NaN

    // 任一端报已开盘 → 卸载
    if (live === OPEN_STATUS_OPENED || http === OPEN_STATUS_OPENED) return false
    if (live === OPEN_STATUS_NOT_OPENED || http === OPEN_STATUS_NOT_OPENED) return true

    const ts = resolveOpenTime(openTime)
    if (ts == null) return false
    // 无显式 status：未到点 / 到点后均展示，等 HTTP 或 WS 报 ===1
    return true
}

/**
 * 开盘门闸是否已放行（可展示 K 线 / 下单 / 价格）。
 */
export function isOpeningContentVisible(params = {}) {
    return !shouldShowOpeningCountdown(params)
}

/**
 * @deprecated 3 分钟 hold 已移除；保留导出避免旧引用报错，恒为 false。
 */
export function isOpeningCountdownHoldingZero() {
    return false
}

/** @deprecated 3 分钟 hold 已移除 */
export const OPENING_HOLDING_ZERO_MAX_MS = 0

/** @deprecated 3 分钟 hold 已移除 */
export function resolveHoldingZeroStartAt() {
    return undefined
}

/** @deprecated 3 分钟 hold 已移除 */
export function isHoldingZeroTimedOut() {
    return false
}
