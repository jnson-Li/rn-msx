import { RESOURCE_TARGET_USER, RESOURCE_USER_SUB_TYPE } from '../constants'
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

/**
 * 用户匹配。
 *
 * 只在「能证明不匹配」时拦截，证明不了一律放行 —— 误伤（该看的人看不到）
 * 比漏放（不该看的人看到）更难被发现，也更难解释。
 *
 * 能判定的：
 * - 未登录：不属于任何已知人群，凡是做了定向的（非「全部」、或配了子类型）都不展示
 * - unverified_kyc：登录用户的 KYC 状态 App 是知道的
 *
 * 判定不了的（需要后端过滤）：
 * - Xcard / 非 Xcard：App 原生侧没有任何持卡状态，Xcard 整块在 webview 里
 * - new / old：缺少「注册多久算新用户」的口径
 * - no_deposit：App 没有入金历史
 *
 * 因此登录用户的 Xcard 定向目前仍然会漏放，必须由 client 接口按登录身份过滤。
 */
export const matchesUser = (item: ResourceItem, viewer: ResourceViewer): boolean => {
    const targeted = item.targetUser !== RESOURCE_TARGET_USER.ALL || item.userSubTypes.length > 0

    // 未登录用户不属于任何人群，定向投放一律不展示
    if (targeted && !viewer.isLoggedIn) return false

    // 子类型是「命中任意一个即可」，所以只有当每一条都能判定且都不成立时才能拦
    if (item.userSubTypes.length > 0) {
        const allDecidable = item.userSubTypes.every(isDecidableSubType)
        if (allDecidable && !item.userSubTypes.some((type) => matchesSubType(type, viewer))) {
            return false
        }
    }

    return true
}

/** App 能自行判定的子类型，其余交给后端 */
const isDecidableSubType = (type: ResourceUserSubType) =>
    type === RESOURCE_USER_SUB_TYPE.UNVERIFIED_KYC

const matchesSubType = (type: ResourceUserSubType, viewer: ResourceViewer): boolean => {
    if (type === RESOURCE_USER_SUB_TYPE.UNVERIFIED_KYC) return !viewer.kycVerified
    // 判定不了的一律算命中，避免误伤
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
