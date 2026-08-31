import { POPUP_FREQUENCY_TYPE } from '../constants'
import type {
    FloatingResource,
    PopupRejectReason,
    PopupResource,
    PopupSelectionContext,
    PopupSelectionResult,
    ResourceDisplayState,
} from '../types'
import { compareBySort, matchesPage, matchesSchedule, matchesUser } from './resourceMatching'

const MINUTE_MS = 60 * 1000

/**
 * 「每 N 分钟一次」缺省 N。
 * 后端没下发间隔时按一天算 —— 宁可少弹，也不要因为缺个字段就变成每次进页面都弹。
 */
const DEFAULT_FREQUENCY_MINUTES = 24 * 60

export const createEmptyDisplayState = (): ResourceDisplayState => ({
    lastShownAt: {},
    shownOnce: {},
    lastShownPopupId: null,
    globalLastShownAt: 0,
    cycleShownIds: [],
    floatingClosed: {},
})

/**
 * 单弹窗频控已经「永久用完」：这个弹窗不会再有下一次，直接退出轮播。
 * 目前只有「每个用户仅展示 1 次」会走到这里。
 */
export const isFrequencyExhausted = (popup: PopupResource, state: ResourceDisplayState): boolean =>
    popup.frequencyType === POPUP_FREQUENCY_TYPE.ONCE_PER_USER && !!state.shownOnce[popup.id]

/**
 * 弹窗正处在自己的冷却期里：这一轮还轮得到它，只是时间没到。
 *
 * 和「用完」分开是有原因的 —— 用完的弹窗离场，冷却中的弹窗占位，见 selectPopup 的排队规则。
 */
export const isCoolingDown = (
    popup: PopupResource,
    state: ResourceDisplayState,
    now: number,
): boolean => {
    if (popup.frequencyType !== POPUP_FREQUENCY_TYPE.EVERY_N_MINUTES) return false

    const minutes = popup.frequencyMinutes > 0 ? popup.frequencyMinutes : DEFAULT_FREQUENCY_MINUTES
    const lastShownAt = state.lastShownAt[popup.id]
    if (!lastShownAt) return false

    // 展示时间落在未来只可能是设备时钟被改过。这条记录不可信，
    // 与其让它把整条队列静默到时钟追上，不如放行 —— 展示一次就会把它覆盖回正常值
    if (lastShownAt > now) return false

    return now - lastShownAt < minutes * MINUTE_MS
}

/**
 * 单弹窗频控。
 * - 每次进入页面均可展示
 * - 每 N 分钟最多展示 1 次
 * - 每个用户仅展示 1 次
 */
export const passesSingleFrequency = (
    popup: PopupResource,
    state: ResourceDisplayState,
    now: number,
): boolean => !isFrequencyExhausted(popup, state) && !isCoolingDown(popup, state, now)

/**
 * 全局控频：任意「受全局控频」的弹窗展示后，间隔内其它受控弹窗不再展示。
 * 不受全局控频的弹窗不被这个间隔拦截，但它自己的单弹窗频控仍然生效。
 */
export const passesGlobalFrequency = (
    popup: PopupResource,
    state: ResourceDisplayState,
    now: number,
    globalFrequencyMinutes: number,
): boolean => {
    if (!popup.globalFrequency) return true
    if (globalFrequencyMinutes <= 0) return true
    if (!state.globalLastShownAt) return true

    return now - state.globalLastShownAt >= globalFrequencyMinutes * MINUTE_MS
}

/**
 * 选出本次进入页面要展示的弹窗。
 *
 * 顺序遵循 MRD 3.2：页面/时间/用户过滤 → sort 升序 → 轮转 → 单弹窗频控 → 全局控频。
 *
 * 「轮转」：已经在本轮展示过的弹窗排到下一轮，
 * 这样后台调整 sort 不会让用户刚看过的弹窗立刻重播。
 * 对应 MRD 3.6 的例子：A(1) B(2) C(3) 看过 A 后新增 D(1)，
 * 下一次展示 D（A 已在本轮展示过被跳过），再下一次展示 B。
 *
 * 「排队不插队」：轮到某个弹窗时它还在自己的冷却期里，就整条队列一起等，
 * 不让排在后面的顶上去。举例 —— A/B/C 都受全局控频 1 分钟，A 另有 5 分钟单频控：
 *
 *     0min A   1min B   2min C    一轮播完
 *     3min ─   4min ─             A 还在冷却，这两分钟静默，B/C 不许插队
 *     5min A   6min B   7min C    A 到点，下一轮仍从 A 开始
 *
 * 少了这条规则，第 3、4 分钟会变成 B、C 再播一遍，
 * B/C 播满两轮 A 才播第二轮，运营配的顺序就失效了。
 *
 * 代价是整页的节奏被最慢的那个弹窗拖住：队列里只要有一个「每日一次」，
 * 一轮播完后其它弹窗都得陪它等满 24 小时。改 sort 救不回来 ——
 * 把长频控的排到最后只是把静默挪后，一天还是只轮得到一圈。
 * 真要让高频弹窗不受牵连，只能把长频控的那个投到别的页面。
 */
export const selectPopup = (
    popups: PopupResource[],
    context: PopupSelectionContext,
): PopupSelectionResult => {
    const { page, now, viewer, state, globalFrequencyMinutes } = context
    const rejected: { id: string; reason: PopupRejectReason }[] = []

    // 队列成员：过了页面/时间/人群三关，且单频控还没用完。
    // 冷却中的弹窗仍然留在队列里 —— 它只是还没到点，位置得给它留着
    const queue = popups
        .filter((popup) => {
            if (!popup.id) {
                return false
            }
            if (!matchesPage(popup, page)) {
                rejected.push({ id: popup.id, reason: 'page' })
                return false
            }
            if (!matchesSchedule(popup, now)) {
                rejected.push({ id: popup.id, reason: 'schedule' })
                return false
            }
            if (!matchesUser(popup, viewer)) {
                rejected.push({ id: popup.id, reason: 'user' })
                return false
            }
            if (isFrequencyExhausted(popup, state)) {
                rejected.push({ id: popup.id, reason: 'single-frequency' })
                return false
            }
            return true
        })
        .sort(compareBySort)

    const cycleMemberIds = queue.map((popup) => popup.id)

    if (queue.length === 0) {
        return { popup: null, resetCycle: false, rejected, cycleMemberIds }
    }

    const shownInCycle = new Set(state.cycleShownIds)
    queue.forEach((popup) => {
        if (shownInCycle.has(popup.id)) {
            rejected.push({ id: popup.id, reason: 'already-shown-in-cycle' })
        }
    })

    let pool = queue.filter((popup) => !shownInCycle.has(popup.id))
    let resetCycle = false

    if (pool.length === 0) {
        // 本轮候选全部展示过，开启新一轮
        resetCycle = true
        pool = queue

        // 新一轮的第一个恰好是上次展示的那个时往后挪一位，避免连续两次同一个弹窗
        if (pool.length > 1 && pool[0].id === state.lastShownPopupId) {
            pool = [...pool.slice(1), pool[0]]
        }
    }

    for (const popup of pool) {
        // 轮到它了但它还在冷却：整条队列陪它一起等，后面的不许插队
        if (isCoolingDown(popup, state, now)) {
            rejected.push({ id: popup.id, reason: 'single-frequency' })
            return { popup: null, resetCycle: false, rejected, cycleMemberIds }
        }

        // 全局控频不一样，它是显式的豁免项：后台勾了「不受全局控频」的弹窗本来就该越过这道闸，
        // 所以这里继续往后找，而不是像冷却那样卡住整条队列
        if (!passesGlobalFrequency(popup, state, now, globalFrequencyMinutes)) {
            rejected.push({ id: popup.id, reason: 'global-frequency' })
            continue
        }

        return { popup, resetCycle, rejected, cycleMemberIds }
    }

    return { popup: null, resetCycle: false, rejected, cycleMemberIds }
}

/**
 * 弹窗真正展示成功后才写入展示历史（MRD 3.5 第 14 步）。
 * 纯函数，返回新的 state，方便测试与持久化。
 *
 * cycleMemberIds 是本次选择时当前页面的队列。轮次重置只清这些 id，
 * 因为 cycleShownIds 是四个 Tab 共用的一个数组：
 * 交易页轮空时把它整个清空，首页下次进来就会从 sort 最小的那个重新开始，
 * 配合「冷却中的弹窗挡住整条队列」会导致首页排在后面的弹窗永远轮不到。
 */
export const recordPopupShown = (
    state: ResourceDisplayState,
    popup: PopupResource,
    now: number,
    resetCycle: boolean,
    cycleMemberIds: string[],
): ResourceDisplayState => {
    const members = new Set(cycleMemberIds)
    const cycleShownIds = resetCycle
        ? state.cycleShownIds.filter((id) => !members.has(id))
        : [...state.cycleShownIds]
    if (!cycleShownIds.includes(popup.id)) {
        cycleShownIds.push(popup.id)
    }

    return {
        ...state,
        lastShownAt: { ...state.lastShownAt, [popup.id]: now },
        shownOnce:
            popup.frequencyType === POPUP_FREQUENCY_TYPE.ONCE_PER_USER
                ? { ...state.shownOnce, [popup.id]: true }
                : state.shownOnce,
        lastShownPopupId: popup.id,
        globalLastShownAt: popup.globalFrequency ? now : state.globalLastShownAt,
        cycleShownIds,
    }
}

/**
 * 资源下架后本地历史会残留它的 id，长期堆积会让轮转集合永远清不空。
 * 每次拉到新列表时按现存 id 裁剪一次。
 */
export const pruneDisplayState = (
    state: ResourceDisplayState,
    knownPopupIds: string[],
): ResourceDisplayState => {
    const popupIds = new Set(knownPopupIds)

    const pickKnown = <T>(source: Record<string, T>, allowed: Set<string>) => {
        const keys = Object.keys(source)
        const kept = keys.filter((key) => allowed.has(key))
        // 没裁掉任何东西就返回原对象，避免每次进入页面都触发一次持久化写盘
        if (kept.length === keys.length) return source

        const next: Record<string, T> = {}
        kept.forEach((key) => {
            next[key] = source[key]
        })
        return next
    }

    // shownOnce 与 floatingClosed 都不裁剪：用户主动关闭是永久静默，
    // 资源临时下架再上架、或某次拉取正好落在生效时间外，都不该让它复活
    const lastShownAt = pickKnown(state.lastShownAt, popupIds)
    const cycleShownIds = state.cycleShownIds.filter((id) => popupIds.has(id))

    if (lastShownAt === state.lastShownAt && cycleShownIds.length === state.cycleShownIds.length) {
        return state
    }

    return { ...state, lastShownAt, cycleShownIds }
}

/**
 * 浮窗选择：同一页面同一时间只展示一个，按 sort 取第一个未被关闭的。
 */
export const selectFloating = (
    floatings: FloatingResource[],
    context: Omit<PopupSelectionContext, 'globalFrequencyMinutes'>,
): FloatingResource | null => {
    const { page, now, viewer, state } = context

    const candidates = floatings
        .filter(
            (item) =>
                !!item.id &&
                matchesPage(item, page) &&
                matchesSchedule(item, now) &&
                matchesUser(item, viewer) &&
                !state.floatingClosed[item.id],
        )
        .sort(compareBySort)

    return candidates[0] ?? null
}
