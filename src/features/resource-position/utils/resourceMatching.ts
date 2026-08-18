import { RESOURCE_USER_SCOPE } from '../constants'
import type { ResourcePage } from '../constants'
import type { ResourceItem } from '../types'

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

/** 页面匹配：page 为空视为全页面投放 */
export const matchesPage = (item: ResourceItem, page: ResourcePage): boolean => {
    if (item.page == null) return true
    return item.page === page
}

/** 用户匹配：目前只区分登录态，后端补充人群包字段后在这里扩展 */
export const matchesUser = (item: ResourceItem, isLoggedIn: boolean): boolean => {
    if (item.userScope === RESOURCE_USER_SCOPE.LOGGED_IN) return isLoggedIn
    if (item.userScope === RESOURCE_USER_SCOPE.LOGGED_OUT) return !isLoggedIn
    return true
}

/** sort 从小到大；sort 相同时用 id 兜底，保证每次进入页面的顺序稳定 */
export const compareBySort = (left: ResourceItem, right: ResourceItem): number => {
    if (left.sort !== right.sort) return left.sort - right.sort
    return left.id.localeCompare(right.id)
}

/** 图标按暗黑模式取值；未配置夜间图时回落到白天图，避免出现空图 */
export const resolveResourceIcon = (item: ResourceItem, isDark: boolean): string => {
    if (isDark && item.darkMode && item.nightIcon) return item.nightIcon
    return item.dayIcon || item.nightIcon
}
