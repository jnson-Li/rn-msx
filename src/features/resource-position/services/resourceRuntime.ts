import type { ResourceDisplayState } from '../types'
import { createEmptyDisplayState } from '../utils/popupSelector'
import { buildDisplayScopeKey, loadDisplayState, saveDisplayState } from './resourceDisplayStore'

/**
 * 资源位展示历史的进程内单例。
 *
 * 四个 Tab 页面的弹窗 hook 和首页浮窗共享同一份 lastShownAt / globalLastShownAt /
 * floatingClosed，放 React state 会导致跨页面同步困难（Tab 页面常驻不卸载），
 * 因此放在模块级，用最小订阅通知需要重渲染的组件。
 *
 * 持久化落在 resourceDisplayStore（AsyncStorage）。写入是 fire-and-forget：
 * 内存里的值立即生效，磁盘慢一拍不影响本次判断。
 */

let scopeKey = buildDisplayScopeKey(null)
let state: ResourceDisplayState = createEmptyDisplayState()
let hydrated = false
let hydrating: Promise<void> | null = null

const listeners = new Set<() => void>()

const notify = () => {
    listeners.forEach((listener) => {
        try {
            listener()
        } catch (error) {
            console.warn('[resource-position] 展示历史订阅回调异常', error)
        }
    })
}

export const subscribeDisplayState = (listener: () => void) => {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

export const getDisplayState = () => state

export const isDisplayStateReady = () => hydrated

/**
 * 切换用户（含登出转 guest）时重新加载对应分片。
 * 同一个 scopeKey 只加载一次，重复调用返回同一个 promise。
 */
export const hydrateDisplayState = (nextScopeKey: string): Promise<void> => {
    if (nextScopeKey === scopeKey && hydrated) return Promise.resolve()
    if (nextScopeKey === scopeKey && hydrating) return hydrating

    scopeKey = nextScopeKey
    hydrated = false
    state = createEmptyDisplayState()
    notify()

    hydrating = loadDisplayState(nextScopeKey)
        .then((loaded) => {
            // 加载期间可能又切了用户，过期结果直接丢弃
            if (scopeKey !== nextScopeKey) return

            state = loaded
            hydrated = true
            notify()
        })
        .finally(() => {
            hydrating = null
        })

    return hydrating
}

export const updateDisplayState = (
    updater: (current: ResourceDisplayState) => ResourceDisplayState,
) => {
    const next = updater(state)
    if (next === state) return state

    state = next
    notify()
    void saveDisplayState(scopeKey, next)

    return next
}

/** 仅供调试与测试使用：清空内存态，不动磁盘 */
export const resetDisplayStateForTest = () => {
    state = createEmptyDisplayState()
    hydrated = false
    hydrating = null
    notify()
}
