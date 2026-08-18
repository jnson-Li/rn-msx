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

const HOUR_MS = 60 * 60 * 1000
const MINUTE_MS = 60 * 1000

/** 「每 N 小时一次」缺省 N；MRD 说明「每日一次」即 N=24 */
const DEFAULT_FREQUENCY_HOURS = 24

export const createEmptyDisplayState = (): ResourceDisplayState => ({
    lastShownAt: {},
    shownOnce: {},
    lastShownPopupId: null,
    globalLastShownAt: 0,
    cycleShownIds: [],
    floatingClosed: {},
})

/**
 * 单弹窗频控。
 * - 每次进入页面均可展示
 * - 每 N 小时最多展示 1 次
 * - 每个用户仅展示 1 次
 */
export const passesSingleFrequency = (
    popup: PopupResource,
    state: ResourceDisplayState,
    now: number,
): boolean => {
    if (popup.frequencyType === POPUP_FREQUENCY_TYPE.ONCE_PER_USER) {
        return !state.shownOnce[popup.id]
    }

    if (popup.frequencyType === POPUP_FREQUENCY_TYPE.EVERY_N_HOURS) {
        const hours = popup.frequencyHours > 0 ? popup.frequencyHours : DEFAULT_FREQUENCY_HOURS
        const lastShownAt = state.lastShownAt[popup.id]
        if (!lastShownAt) return true
        return now - lastShownAt >= hours * HOUR_MS
    }

    return true
}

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
 * 顺序遵循 MRD 3.2：页面/时间/用户过滤 → 单弹窗频控 → sort 升序 → 逐个检查全局控频。
 *
 * 额外的一层是「轮转」：已经在本轮展示过的弹窗排到下一轮，
 * 这样后台调整 sort 不会让用户刚看过的弹窗立刻重播。
 * 对应 MRD 3.6 的例子：A(1) B(2) C(3) 看过 A 后新增 D(1)，
 * 下一次展示 D（A 已在本轮展示过被跳过），再下一次展示 B。
 */
export const selectPopup = (
    popups: PopupResource[],
    context: PopupSelectionContext,
): PopupSelectionResult => {
    const { page, now, isLoggedIn, state, globalFrequencyMinutes } = context
    const rejected: { id: string; reason: PopupRejectReason }[] = []

    const eligible = popups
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
            if (!matchesUser(popup, isLoggedIn)) {
                rejected.push({ id: popup.id, reason: 'user' })
                return false
            }
            if (!passesSingleFrequency(popup, state, now)) {
                rejected.push({ id: popup.id, reason: 'single-frequency' })
                return false
            }
            return true
        })
        .sort(compareBySort)

    if (eligible.length === 0) {
        return { popup: null, resetCycle: false, rejected }
    }

    const shownInCycle = new Set(state.cycleShownIds)
    let pool = eligible.filter((popup) => !shownInCycle.has(popup.id))
    let resetCycle = false

    if (pool.length === 0) {
        // 本轮候选全部展示过，开启新一轮
        resetCycle = true
        pool = eligible
        eligible.forEach((popup) => {
            if (shownInCycle.has(popup.id)) {
                rejected.push({ id: popup.id, reason: 'already-shown-in-cycle' })
            }
        })

        // 新一轮的第一个恰好是上次展示的那个时往后挪一位，避免连续两次同一个弹窗
        if (pool.length > 1 && pool[0].id === state.lastShownPopupId) {
            pool = [...pool.slice(1), pool[0]]
        }
    } else {
        eligible.forEach((popup) => {
            if (shownInCycle.has(popup.id)) {
                rejected.push({ id: popup.id, reason: 'already-shown-in-cycle' })
            }
        })
    }

    for (const popup of pool) {
        if (!passesGlobalFrequency(popup, state, now, globalFrequencyMinutes)) {
            rejected.push({ id: popup.id, reason: 'global-frequency' })
            continue
        }

        return { popup, resetCycle, rejected }
    }

    return { popup: null, resetCycle: false, rejected }
}

/**
 * 弹窗真正展示成功后才写入展示历史（MRD 3.5 第 14 步）。
 * 纯函数，返回新的 state，方便测试与持久化。
 */
export const recordPopupShown = (
    state: ResourceDisplayState,
    popup: PopupResource,
    now: number,
    resetCycle: boolean,
): ResourceDisplayState => {
    const cycleShownIds = resetCycle ? [] : [...state.cycleShownIds]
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
    knownFloatingIds: string[],
): ResourceDisplayState => {
    const popupIds = new Set(knownPopupIds)
    const floatingIds = new Set(knownFloatingIds)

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

    // shownOnce 不裁剪：资源临时下架再上架不应让「仅展示一次」的弹窗复活
    const lastShownAt = pickKnown(state.lastShownAt, popupIds)
    const floatingClosed = pickKnown(state.floatingClosed, floatingIds)
    const cycleShownIds = state.cycleShownIds.filter((id) => popupIds.has(id))

    if (
        lastShownAt === state.lastShownAt &&
        floatingClosed === state.floatingClosed &&
        cycleShownIds.length === state.cycleShownIds.length
    ) {
        return state
    }

    return { ...state, lastShownAt, cycleShownIds, floatingClosed }
}

/**
 * 浮窗选择：同一页面同一时间只展示一个，按 sort 取第一个未被关闭的。
 */
export const selectFloating = (
    floatings: FloatingResource[],
    context: Omit<PopupSelectionContext, 'globalFrequencyMinutes'>,
): FloatingResource | null => {
    const { page, now, isLoggedIn, state } = context

    const candidates = floatings
        .filter(
            (item) =>
                !!item.id &&
                matchesPage(item, page) &&
                matchesSchedule(item, now) &&
                matchesUser(item, isLoggedIn) &&
                !state.floatingClosed[item.id],
        )
        .sort(compareBySort)

    return candidates[0] ?? null
}
