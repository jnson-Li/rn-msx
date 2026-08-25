import { getCardList } from '@/api/xcard'

/**
 * 当前用户是否持有 Xcard。
 *
 * 弹窗的 target_user_type 有「仅 Xcard」「仅非 Xcard」两档，但用户资料接口
 * （/api/v1/binding/profile）里没有任何持卡标识，只能问一次卡列表：
 * POST /api/v1/xcard/card/list 返回 { count, list }，count > 0 即持卡。
 *
 * 只在真的有定向弹窗时才会被调用（见 hooks/useResourceSegments），
 * 并且按用户缓存整个会话 —— 持卡状态不会在一次会话里反复变化，
 * 没必要每次进页面都打一次。
 *
 * 拿不到结果时返回 null（未知），上层按「判断不了就放行」处理：
 * 误伤（该看的人看不到）比漏放更难被发现，也更难解释。
 */

interface CacheEntry {
    scope: string
    hasXcard: boolean
}

let cache: CacheEntry | null = null
let inflight: { scope: string; task: Promise<boolean | null> } | null = null

const fetchHasXcard = async (): Promise<boolean | null> => {
    try {
        const response = await getCardList({})
        const envelope = response as
            | { data?: { count?: number; list?: unknown[] | null }; extra?: { code?: number } }
            | undefined

        // request.js 只有 401 和网络错误会 reject，业务失败要看 code
        if (envelope?.extra?.code !== 0) return null

        const count = envelope.data?.count
        if (typeof count === 'number') return count > 0

        // count 缺失时退回看列表本身，list 为 null 表示没有卡
        const list = envelope.data?.list
        if (Array.isArray(list)) return list.length > 0

        return null
    } catch (error) {
        console.warn('[resource-position] 持卡状态获取失败', error)
        return null
    }
}

/**
 * @param scope 用户维度的缓存键（邮箱或 guest），换用户时自动重新取
 */
export const resolveHasXcard = async (scope: string): Promise<boolean | null> => {
    if (cache && cache.scope === scope) return cache.hasXcard

    if (inflight && inflight.scope === scope) return inflight.task

    const task = fetchHasXcard().then((hasXcard) => {
        // 未知结果不进缓存，下次进页面再试一次
        if (hasXcard != null) cache = { scope, hasXcard }
        return hasXcard
    })

    inflight = { scope, task }
    task.finally(() => {
        if (inflight?.task === task) inflight = null
    })

    return task
}

export const invalidateXcardStatus = () => {
    cache = null
}
