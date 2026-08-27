import { NEW_USER_WINDOW_DAYS, RESOURCE_TARGET_USER, RESOURCE_USER_SUB_TYPE } from '../constants'
import type { ResourcePage, ResourceUserSubType } from '../constants'
import type { PopupResource, ResourceItem, ResourceViewer } from '../types'
import { resolveLocalizedText } from './localizedText'

/**
 * 生效时间：未到上架时间、已下架、已过期的资源都不展示。
 * 后端未下发时间字段时视为长期有效。
 */
export const matchesSchedule = (item: ResourceItem, now: number): boolean => {
    if (item.disabled) return false
    if (item.startAt != null && now < item.startAt) return false
    if (item.endAt != null && now > item.endAt) return false
    return true
}

/** 页面匹配：pages 为空视为全页面投放；"home,trade" 会命中两个页面 */
export const matchesPage = (item: ResourceItem, page: ResourcePage): boolean => {
    if (item.pages.length === 0) return true
    return item.pages.includes(page)
}

/** 三态判定：true 命中，false 不命中，null 判断不了 */
type Verdict = boolean | null

const NEW_USER_WINDOW_MS = NEW_USER_WINDOW_DAYS * 24 * 60 * 60 * 1000

/** 展示用户：全部 / 仅 Xcard / 仅非 Xcard */
const judgeTargetUser = (item: ResourceItem, viewer: ResourceViewer): Verdict => {
    if (item.targetUser === RESOURCE_TARGET_USER.ALL) return true
    if (viewer.hasXcard == null) return null

    return item.targetUser === RESOURCE_TARGET_USER.XCARD ? viewer.hasXcard : !viewer.hasXcard
}

/** 用户子类型 */
const judgeSubType = (type: ResourceUserSubType, viewer: ResourceViewer): Verdict => {
    if (type === RESOURCE_USER_SUB_TYPE.UNVERIFIED_KYC) return !viewer.kycVerified

    if (type === RESOURCE_USER_SUB_TYPE.NO_DEPOSIT) {
        return viewer.hasDeposit == null ? null : !viewer.hasDeposit
    }

    if (type === RESOURCE_USER_SUB_TYPE.NEW || type === RESOURCE_USER_SUB_TYPE.OLD) {
        if (viewer.registeredAt == null) return null
        const isNew = Date.now() - viewer.registeredAt <= NEW_USER_WINDOW_MS
        return type === RESOURCE_USER_SUB_TYPE.NEW ? isNew : !isNew
    }

    return null
}

/**
 * 用户匹配。
 *
 * 只在「能证明不匹配」时拦截，判断不了一律放行 —— 误伤（该看的人看不到）
 * 比漏放更难被发现，也更难解释。
 *
 * 判定依据：
 * - is_login：后台显式要求登录，未登录直接不展示
 * - 未登录：不属于任何已知人群，凡是做了定向的一律不展示
 * - Xcard / 非 Xcard：services/userSegmentStatus 查卡列表，count > 0 即持卡
 * - unverified_kyc：profile 的 kyc 字段
 * - no_deposit：services/userSegmentStatus 查充值记录，count > 0 即入过金
 * - new / old：profile 的 created_at 配 NEW_USER_WINDOW_DAYS 口径
 *
 * user_sub_type 是「命中任意一个即可」，所以只有当每一条都能判定
 * 且都不成立时才拦得住；某一项取不到状态时整条规则放行，不做半截过滤。
 */
export const matchesUser = (item: ResourceItem, viewer: ResourceViewer): boolean => {
    // 后台显式勾了「需要登录」
    if (item.requiresLogin && !viewer.isLoggedIn) return false

    const targeted = item.targetUser !== RESOURCE_TARGET_USER.ALL || item.userSubTypes.length > 0

    // 未登录用户不属于任何人群，定向投放一律不展示
    if (targeted && !viewer.isLoggedIn) return false

    if (judgeTargetUser(item, viewer) === false) return false

    if (item.userSubTypes.length > 0) {
        const verdicts = item.userSubTypes.map((type) => judgeSubType(type, viewer))
        const allDecidable = verdicts.every((verdict) => verdict != null)
        if (allDecidable && !verdicts.some(Boolean)) return false
    }

    return true
}

/**
 * sort 从小到大；sort 相同时用 id 兜底，保证每次进入页面的顺序稳定。
 * id 按数值比，字符串比较会把 "10" 排到 "9" 前面。
 */
export const compareBySort = (left: ResourceItem, right: ResourceItem): number => {
    if (left.sort !== right.sort) return left.sort - right.sort

    const leftId = Number(left.id)
    const rightId = Number(right.id)
    if (Number.isFinite(leftId) && Number.isFinite(rightId) && leftId !== rightId) {
        return leftId - rightId
    }

    return left.id.localeCompare(right.id)
}

/**
 * 图标按暗黑模式取值；未启用暗黑模式独立图或未配置夜间图时回落到白天图。
 *
 * 弹窗图标是按语言配置的，所以要带上当前语言；浮窗是单图，
 * resolveLocalizedText 收到字符串会原样返回。
 */
export const resolveResourceIcon = (
    item: ResourceItem,
    isDark: boolean,
    languageId?: string | null,
): string => {
    const day = resolveLocalizedText(item.dayIcon, languageId)
    const night = resolveLocalizedText(item.nightIcon, languageId)

    if (isDark && item.darkMode && night) return night
    return day || night
}

/**
 * 弹窗当前语言下是否有东西可画。
 *
 * 图和文案都为空时组件会渲染出 null —— 用户什么都看不到，
 * 但曝光已经记进展示历史，之后所有弹窗都会被频控挡掉。
 * 所以这一层必须在「决定展示哪个弹窗」之前挡掉，不能等到渲染时才发现。
 */
export const hasRenderableContent = (
    popup: PopupResource,
    isDark: boolean,
    languageId?: string | null,
): boolean => {
    if (resolveResourceIcon(popup, isDark, languageId)) return true
    if (resolveLocalizedText(popup.title, languageId)) return true
    return !!resolveLocalizedText(popup.content, languageId)
}
