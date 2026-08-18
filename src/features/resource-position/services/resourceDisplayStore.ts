import AsyncStorage from '@react-native-async-storage/async-storage'

import { RESOURCE_DISPLAY_STORAGE_KEY } from '../constants'
import type { ResourceDisplayState } from '../types'
import { createEmptyDisplayState } from '../utils/popupSelector'

/**
 * 资源位展示历史本地存储。
 *
 * 按用户分片：「每个用户仅展示 1 次」「N 小时内不再展示」都是用户维度的规则，
 * 存成全局的话换号登录会串档。分片 key 沿用 useRechargeNotice 的写法（email，未登录用 guest）。
 *
 * 后端若最终决定把展示历史放服务端，这一层换成接口读写即可，
 * selectPopup / recordPopupShown 是纯函数，不需要跟着改。
 */

export const buildDisplayScopeKey = (userEmail?: string | null) =>
    `${RESOURCE_DISPLAY_STORAGE_KEY}:${userEmail || 'guest'}`

const toRecord = <T>(value: unknown, isValid: (item: unknown) => item is T): Record<string, T> => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}

    const source = value as Record<string, unknown>
    const result: Record<string, T> = {}

    Object.keys(source).forEach((key) => {
        const item = source[key]
        if (isValid(item)) result[key] = item
    })

    return result
}

const isTimestamp = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value) && value > 0

const isTrue = (value: unknown): value is true => value === true

/** 本地数据可能来自旧版本或被手工改过，读出来一律做一次结构校验 */
export const sanitizeDisplayState = (value: unknown): ResourceDisplayState => {
    const empty = createEmptyDisplayState()
    if (!value || typeof value !== 'object') return empty

    const source = value as Record<string, unknown>

    return {
        lastShownAt: toRecord(source.lastShownAt, isTimestamp),
        shownOnce: toRecord(source.shownOnce, isTrue),
        lastShownPopupId:
            typeof source.lastShownPopupId === 'string' && source.lastShownPopupId
                ? source.lastShownPopupId
                : null,
        globalLastShownAt: isTimestamp(source.globalLastShownAt) ? source.globalLastShownAt : 0,
        cycleShownIds: Array.isArray(source.cycleShownIds)
            ? source.cycleShownIds.filter((id): id is string => typeof id === 'string' && !!id)
            : [],
        floatingClosed: toRecord(source.floatingClosed, isTrue),
    }
}

export const loadDisplayState = async (scopeKey: string): Promise<ResourceDisplayState> => {
    try {
        const raw = await AsyncStorage.getItem(scopeKey)
        if (!raw) return createEmptyDisplayState()
        return sanitizeDisplayState(JSON.parse(raw))
    } catch {
        // 读不出来就当作没有历史，宁可多展示一次也不要卡住资源位
        return createEmptyDisplayState()
    }
}

export const saveDisplayState = async (
    scopeKey: string,
    state: ResourceDisplayState,
): Promise<void> => {
    try {
        await AsyncStorage.setItem(scopeKey, JSON.stringify(state))
    } catch {
        // 持久化失败时内存里的 state 仍然生效，本次启动的频控不受影响
    }
}

export const clearDisplayState = async (scopeKey: string): Promise<void> => {
    try {
        await AsyncStorage.removeItem(scopeKey)
    } catch {
        // ignore
    }
}
