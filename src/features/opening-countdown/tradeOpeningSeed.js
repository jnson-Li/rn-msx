import { normalizeOpenStatus, resolveOpenTime } from './openingFields'

/** 无开盘种子时复用同一引用，避免下游 effect 因 `{}` 新引用重复跑 */
export const EMPTY_OPENING_SEED = Object.freeze({})

/**
 * 仅接受显式 1|2（1 已开盘 / 2 未开盘）；拒绝 null / '' / 0。
 * @returns {1|2|undefined}
 */
export function normalizeOpenStatusValue(openStatus) {
    return normalizeOpenStatus(openStatus)
}

/**
 * 从详情/列表对象提取跳转交易页时携带的开盘字段，避免交易页等详情接口时闪一下下单区。
 */
export function pickOpeningRouteParams(source) {
    if (!source || typeof source !== 'object') return EMPTY_OPENING_SEED

    const openTime = resolveOpenTime(source.open_time ?? source.openTime)
    const openStatus = normalizeOpenStatusValue(source.open_status ?? source.openStatus)
    if (openTime == null && openStatus == null) return EMPTY_OPENING_SEED

    const params = {}
    if (openTime != null) params.openTime = openTime
    if (openStatus != null) params.openStatus = openStatus
    return params
}

/**
 * 从交易页 route.params 生成开盘种子；symbol 不一致或无有效字段时返回空种子。
 */
export function buildOpeningSeedFromRoute(routeParams, currentSymbol) {
    if (!routeParams || typeof routeParams !== 'object') return EMPTY_OPENING_SEED

    if (
        routeParams.symbol &&
        currentSymbol &&
        String(routeParams.symbol) !== String(currentSymbol)
    ) {
        return EMPTY_OPENING_SEED
    }

    return pickOpeningRouteParams(routeParams)
}

/**
 * 合并路由开盘种子与详情对象（详情优先）。
 * 开盘字段经归一化，避免 null 残留被当成未开盘。
 * 注意：列表门闸伪造的 seed=1 仅作首屏；详情显式 1|2 一律覆盖 seed。
 */
export function mergeOpeningSeed(detail, openingSeed) {
    const seed =
        openingSeed && typeof openingSeed === 'object' ? openingSeed : EMPTY_OPENING_SEED
    const base = detail && typeof detail === 'object' ? detail : {}

    const openTime =
        resolveOpenTime(base.open_time ?? base.openTime) ??
        resolveOpenTime(seed.open_time ?? seed.openTime)
    const detailStatus = normalizeOpenStatusValue(base.open_status ?? base.openStatus)
    const seedStatus = normalizeOpenStatusValue(seed.open_status ?? seed.openStatus)
    // 详情带了显式状态则覆盖种子（含列表伪造的 1）；否则才用种子兜底首屏
    const openStatus = detailStatus ?? seedStatus

    return {
        ...seed,
        ...base,
        openTime,
        open_time: openTime,
        openStatus,
        open_status: openStatus,
    }
}
