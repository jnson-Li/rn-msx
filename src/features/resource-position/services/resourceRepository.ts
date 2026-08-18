import { getFloatingResourceList, getPopupResourceList } from '@/api/resource-position'

import { DEFAULT_GLOBAL_FREQUENCY_MINUTES } from '../constants'
import type { ResourcePage } from '../constants'
import type { FloatingResource, PopupResource } from '../types'
import {
    normalizeFloatingList,
    normalizePopupList,
    resolveGlobalFrequencyMinutes,
} from '../utils/normalizeResource'

/**
 * 资源位数据仓库：请求、字段规范化，外加一层内存缓存。
 *
 * 两个必须自己扛的点：
 * 1. PendingQueen 只做请求登记，不做去重（api/pending-queen.js），四个 Tab 的 focus
 *    会密集触发同一个接口，这里必须自带 in-flight 合并 + TTL 缓存。
 * 2. 业务失败不会走 catch：request.js 只在 401 和网络层错误时 reject，
 *    其余情况 resolve 出 { data, extra: { code } }，成功码是 0（不是 200）。
 *
 * 缓存是否落盘、离线是否沿用上次数据，在 MRD 里是 P1 待确认项，这里只放内存。
 */

const RESOURCE_LIST_TTL_MS = 5 * 60 * 1000

export interface ResourceBundle {
    popups: PopupResource[]
    floatings: FloatingResource[]
    globalFrequencyMinutes: number
}

interface CacheEntry extends ResourceBundle {
    fetchedAt: number
}

const EMPTY_BUNDLE: ResourceBundle = {
    popups: [],
    floatings: [],
    globalFrequencyMinutes: DEFAULT_GLOBAL_FREQUENCY_MINUTES,
}

const cache = new Map<ResourcePage, CacheEntry>()
const inflight = new Map<ResourcePage, Promise<ResourceBundle>>()

/** 接口可能返回 popupList / floatingList / list / items，甚至直接返回数组 */
const pickList = (payload: unknown, primaryKey: string): unknown[] => {
    if (Array.isArray(payload)) return payload
    if (!payload || typeof payload !== 'object') return []

    const record = payload as Record<string, unknown>
    for (const key of [primaryKey, 'list', 'items', 'records']) {
        const value = record[key]
        if (Array.isArray(value)) return value
    }

    return []
}

/**
 * request.js 的响应拦截器在非 200 / 非 JSON 时没有 else 分支，会 resolve 出 undefined，
 * 所以这里每一层都要可选链；业务码非 0 视为「服务端答复了但没有数据」，不当异常处理。
 */
const unwrap = (response: unknown, label: string): unknown => {
    const envelope = response as
        | { data?: unknown; extra?: { code?: number; msg?: string } }
        | undefined
    const code = envelope?.extra?.code

    if (code !== 0) {
        console.warn(`[resource-position] ${label} 业务码非 0`, code, envelope?.extra?.msg)
        return null
    }

    return envelope?.data
}

const fetchBundle = async (page: ResourcePage): Promise<ResourceBundle> => {
    // 一个接口挂掉不能连累另一个：弹窗拉失败时浮窗照常展示
    const [popupResult, floatingResult] = await Promise.allSettled([
        getPopupResourceList({ page }),
        getFloatingResourceList({ page }),
    ])

    if (popupResult.status === 'rejected') {
        console.warn('[resource-position] popup 列表请求失败', popupResult.reason)
    }
    if (floatingResult.status === 'rejected') {
        console.warn('[resource-position] floating 列表请求失败', floatingResult.reason)
    }

    const popupPayload =
        popupResult.status === 'fulfilled' ? unwrap(popupResult.value, 'popup') : null
    const floatingPayload =
        floatingResult.status === 'fulfilled' ? unwrap(floatingResult.value, 'floating') : null

    return {
        popups: normalizePopupList(pickList(popupPayload, 'popupList')),
        floatings: normalizeFloatingList(pickList(floatingPayload, 'floatingList')),
        globalFrequencyMinutes: resolveGlobalFrequencyMinutes(popupPayload),
    }
}

/**
 * 取当前页面的资源位配置。永不抛错——资源位是装饰性的，
 * 拉不到就当作没有配置，绝不能让它把页面拖进错误态。
 */
export const loadResourceBundle = async (
    page: ResourcePage,
    { force = false }: { force?: boolean } = {},
): Promise<ResourceBundle> => {
    const cached = cache.get(page)
    if (!force && cached && Date.now() - cached.fetchedAt < RESOURCE_LIST_TTL_MS) {
        return cached
    }

    const pending = inflight.get(page)
    if (pending) return pending

    const task = fetchBundle(page)
        .then((bundle) => {
            cache.set(page, { ...bundle, fetchedAt: Date.now() })
            return bundle
        })
        .catch((error) => {
            console.warn('[resource-position] 资源位配置加载失败', page, error)
            // 网络抖动时沿用上一次成功的数据，避免弹窗/浮窗忽有忽无
            return cache.get(page) ?? EMPTY_BUNDLE
        })
        .finally(() => {
            inflight.delete(page)
        })

    inflight.set(page, task)
    return task
}

/** 登录态、语言变化都会改变下发内容，需要丢弃缓存重新拉取 */
export const invalidateResourceCache = () => {
    cache.clear()
}
