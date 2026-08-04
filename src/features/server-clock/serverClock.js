import { getSystemTime } from '@/api/system'

/** offset = serverTime - localNow；校准后的现在 = Date.now() + offset */
let offsetMs = 0
let syncedAt = 0
let inFlight = null

const listeners = new Set()

function notify() {
    listeners.forEach((listener) => {
        try {
            listener(offsetMs)
        } catch (error) {
            console.warn('[server-clock] listener error:', error)
        }
    })
}

/**
 * 当前校准后的服务端时间（毫秒）
 * 未成功校时前 offset=0，等价于本机时间
 */
export function getServerNow() {
    return Date.now() + offsetMs
}

/** 当前偏移量（ms），失败保持旧值；从未成功则为 0 */
export function getServerClockOffset() {
    return offsetMs
}

/** 最近一次成功校时的本地时间戳；从未成功为 0 */
export function getServerClockSyncedAt() {
    return syncedAt
}

/**
 * 订阅 offset 变化（倒计时等可立即重算）
 * @returns {() => void} unsubscribe
 */
export function subscribeServerClock(listener) {
    if (typeof listener !== 'function') return () => {}
    listeners.add(listener)
    return () => listeners.delete(listener)
}

/**
 * 拉取服务端时间并更新 offset。
 * 失败时保持旧 offset（从未成功则为 0）。
 * 并发调用会复用同一次 in-flight 请求。
 */
export async function syncServerClock() {
    if (inFlight) return inFlight

    inFlight = (async () => {
        try {
            const res = await getSystemTime()
            const serverTime = Number(res?.data?.serverTime)
            if (!Number.isFinite(serverTime) || serverTime <= 0) {
                console.warn('[server-clock] invalid serverTime:', res?.data?.serverTime)
                return offsetMs
            }

            offsetMs = serverTime - Date.now()
            syncedAt = Date.now()
            notify()
            return offsetMs
        } catch (error) {
            console.warn('[server-clock] sync failed, keep offset:', offsetMs, error?.message || error)
            return offsetMs
        } finally {
            inFlight = null
        }
    })()

    return inFlight
}
