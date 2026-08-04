import { OPEN_STATUS_OPENED, pickOpenStatus } from './openingFields'
import { pickOpeningRouteParams } from './tradeOpeningSeed'

/**
 * 列表门闸已放行时，跳转携带伪造的已开盘状态（info / WS 卸载均适用）。
 * HTTP 本身已是 1 时保持 1；仍为 2 但本地 dismissed 时写成 1，避免下页闪倒计时。
 *
 * @param {object} item
 * @param {{ isDismissed?: (key: string) => boolean, getRowCountdownState?: (item: object) => { itemKey?: string }, enrichItemForNavigation?: (item: object) => object } | null | undefined} countdownCtx
 */
export function enrichItemWithListOpeningGate(item, countdownCtx) {
    if (!item || typeof item !== 'object') return item
    if (typeof countdownCtx?.enrichItemForNavigation === 'function') {
        return countdownCtx.enrichItemForNavigation(item)
    }

    const httpStatus = pickOpenStatus(item)
    if (httpStatus === OPEN_STATUS_OPENED) {
        return {
            ...item,
            openStatus: OPEN_STATUS_OPENED,
            open_status: OPEN_STATUS_OPENED,
        }
    }

    const state = countdownCtx?.getRowCountdownState?.(item)
    const itemKey = state?.itemKey
    const dismissed = itemKey ? !!countdownCtx?.isDismissed?.(itemKey) : false
    if (!dismissed) return item

    return {
        ...item,
        openStatus: OPEN_STATUS_OPENED,
        open_status: OPEN_STATUS_OPENED,
    }
}

/**
 * 从列表行生成带门闸结论的开盘路由字段（可与其它 params 合并）。
 */
export function pickOpeningRouteParamsWithListGate(item, countdownCtx) {
    return pickOpeningRouteParams(enrichItemWithListOpeningGate(item, countdownCtx))
}
