import AsyncStorage from '@react-native-async-storage/async-storage'
import { appStore, persistor, resetAppSession } from '@/store'
import { syncToken } from '@/views/webview/sync'
import { navigationRef } from '@/navigation/navigation'
import { WITHDRAW_ADDRESS_TIP_DISMISSED_UNTIL_KEY } from '@/constants/storageKeys'
import { logout as logoutApi } from '@/api/auth'

// 退出登录期间的全局标记，主动退出与被动强退共用一个开关：
// 1. 两条路径互相去重，避免各自 reset 一次导致登录页闪两次
// 2. 清除 token 后各页面残留的轮询/在途请求会陆续返回 401，退出期间要忽略掉
let loggingOut = false
let loggingOutReleaseTimer = null

// 退出后仍可能有请求陆续返回 401，延迟解除标记把这些回包一起吞掉
const LOGGING_OUT_RELEASE_DELAY = 1000

export function isLoggingOut() {
    return loggingOut
}

/** 抢占退出流程；返回 false 表示已有一次退出在进行中 */
function beginLogout() {
    if (loggingOut) return false

    if (loggingOutReleaseTimer) {
        clearTimeout(loggingOutReleaseTimer)
        loggingOutReleaseTimer = null
    }
    loggingOut = true
    return true
}

function endLogout() {
    if (loggingOutReleaseTimer) {
        clearTimeout(loggingOutReleaseTimer)
    }
    loggingOutReleaseTimer = setTimeout(() => {
        loggingOut = false
        loggingOutReleaseTimer = null
    }, LOGGING_OUT_RELEASE_DELAY)
}

function isAlreadyOnLoginRoot() {
    const routes = navigationRef.getRootState()?.routes
    return Array.isArray(routes) && routes.length === 1 && routes[0]?.name === 'Login'
}

/**
 * 跳转登录页。栈里已经只剩登录页时不再 reset：
 * reset 每次都会生成新的 route key，重复调用会把登录页卸载重挂（iOS 上表现为闪两次）
 */
export function resetToLogin() {
    if (!navigationRef.isReady()) return
    if (isAlreadyOnLoginRoot()) return

    navigationRef.reset({
        index: 0,
        routes: [{ name: 'Login' }],
    })
}

/**
 * 清除本地会话缓存（不清除 Intercom token，由调用方处理）
 */
async function _clearLocalSession() {
    // 先置为未登录，让各页面依赖 isLoggedIn 的轮询尽早停掉，少打一批注定 401 的请求
    appStore.dispatch(resetAppSession())
    syncToken('')

    await AsyncStorage.removeItem('token')
    await AsyncStorage.removeItem(WITHDRAW_ADDRESS_TIP_DISMISSED_UNTIL_KEY)
    await persistor.flush()
}

/**
 * 主动退出登录：调用服务端退出接口，然后清除本地缓存并跳转登录页
 * 适用于用户主动点击退出（个人中心、侧边栏等场景）
 */
export async function clearSessionAndLogout() {
    if (!beginLogout()) return

    try {
        // 解绑推送设备：内部先快照 token 再发请求，不 await、不阻塞登出
        // 懒加载避免 require cycle（logout -> jpush -> app-push -> request -> handle-response-error -> logout）
        const { unbindJPushDevice } = require('@/utils/jpush')
        unbindJPushDevice()
        // 服务端退出失败不阻塞本地退出，否则用户会卡在已点退出但仍处于登录态的页面
        try {
            await logoutApi()
        } catch (error) {
            console.error('[logout] 服务端退出接口失败:', error)
        }

        await _clearLocalSession()
        resetToLogin()
    } finally {
        endLogout()
    }
}

/**
 * 强制退出登录（如 token 过期被踢）
 * 会尝试调用服务端接口，但即使接口失败也会清除本地缓存并跳转登录页
 */
export async function forceLogoutToLogin() {
    if (!beginLogout()) return

    try {
        // 与主动退出保持一致：被踢下线同样要解绑并停推，否则设备会继续收到推送
        const { unbindJPushDevice } = require('@/utils/jpush')
        unbindJPushDevice()

        const { clearServiceToken } = require('@/utils/intercom')
        await clearServiceToken()

        // 尝试调用服务端退出接口，失败不阻塞
        try {
            await logoutApi()
        } catch {}

        await _clearLocalSession()
        resetToLogin()
    } finally {
        endLogout()
    }
}
