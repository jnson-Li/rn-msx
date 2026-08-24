import { RESOURCE_USER_SCOPE } from '../constants'
import type { ResourcePage } from '../constants'
import type { PopupResource, ResourceItem } from '../types'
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

/** 用户匹配：人群定向在后端完成，这里只保留登录态这一层兜底 */
export const matchesUser = (item: ResourceItem, isLoggedIn: boolean): boolean => {
    if (item.userScope === RESOURCE_USER_SCOPE.LOGGED_IN) return isLoggedIn
    if (item.userScope === RESOURCE_USER_SCOPE.LOGGED_OUT) return !isLoggedIn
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
