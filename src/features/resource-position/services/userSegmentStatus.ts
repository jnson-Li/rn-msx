import { getCardList } from '@/api/xcard'
import { getDepositWithdrawRecord } from '@/api/us-trade'

/**
 * 人群定向需要、但用户资料接口没有的两项状态：是否持卡、是否入过金。
 *
 * profile（/api/v1/binding/profile）返回的字段里两个都没有，只能各问一次列表接口：
 * - 持卡：POST /api/v1/xcard/card/list        → { count, list }，count > 0 即持卡
 * - 入金：GET  /api/v1/stock_wallet/history/2 → { count, list }，count > 0 即入过金
 *         （type 1 是提现，2 是充值，见 api/us-trade.getDepositWithdrawRecord）
 *
 * 两个都只在列表里真的有对应定向的条目时才会被调用（见 hooks/useResourceViewer），
 * 并且按用户缓存整个会话 —— 这两项不会在一次会话里反复变化。
 *
 * 拿不到结果时返回 null（未知），上层按「判断不了就放行」处理：
 * 误伤（该看的人看不到）比漏放更难被发现，也更难解释。
 */

interface CacheEntry {
    scope: string
    value: boolean
}

type Lookup = () => Promise<boolean | null>

const caches = new Map<string, CacheEntry>()
const inflight = new Map<string, { scope: string; task: Promise<boolean | null> }>()

/** 两个接口的返回体同形：{ count, list }，count 缺失时退回看 list 本身 */
const readCount = (response: unknown): boolean | null => {
    const envelope = response as
        | { data?: { count?: number; list?: unknown[] | null }; extra?: { code?: number } }
        | undefined

    // request.js 只有 401 和网络错误会 reject，业务失败要看 code
    if (envelope?.extra?.code !== 0) return null

    const count = envelope.data?.count
    if (typeof count === 'number') return count > 0

    const list = envelope.data?.list
    if (Array.isArray(list)) return list.length > 0

    return null
}

const cachedLookup = (key: string, scope: string, lookup: Lookup): Promise<boolean | null> => {
    const cached = caches.get(key)
    if (cached && cached.scope === scope) return Promise.resolve(cached.value)

    const pending = inflight.get(key)
    if (pending && pending.scope === scope) return pending.task

    const task = lookup().then((value) => {
        // 未知结果不进缓存，下次进页面再试一次
        if (value != null) caches.set(key, { scope, value })
        return value
    })

    inflight.set(key, { scope, task })
    task.finally(() => {
        if (inflight.get(key)?.task === task) inflight.delete(key)
    })

    return task
}

/** @param scope 用户维度的缓存键（邮箱或 guest），换用户时自动重新取 */
export const resolveHasXcard = (scope: string) =>
    cachedLookup('xcard', scope, async () => {
        try {
            return readCount(await getCardList({}))
        } catch (error) {
            console.warn('[resource-position] 持卡状态获取失败', error)
            return null
        }
    })

/** @param scope 同上 */
export const resolveHasDeposit = (scope: string) =>
    cachedLookup('deposit', scope, async () => {
        try {
            // 只需要知道有没有，取 1 条即可
            return readCount(await getDepositWithdrawRecord({ type: 2, pageIndex: 1, pageSize: 1 }))
        } catch (error) {
            console.warn('[resource-position] 入金状态获取失败', error)
            return null
        }
    })

export const invalidateUserSegmentStatus = () => {
    caches.clear()
}
