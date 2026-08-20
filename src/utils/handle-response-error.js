import { forceLogoutToLogin, isLoggingOut } from '@/utils/logout'

let globalToast = null
let tFunc = null
let tFuncReady = false
let lastToastMessage = ''
let lastToastTime = 0
let unauthorizedLogoutHandling = false
const pendingTranslations = []
const TOAST_INTERVAL = 2000 // 2秒内不重复提示相同错误

export function setGlobalToast(toastInstance) {
    globalToast = toastInstance
}

/**
 * 命令式弹出 Toast（供 React 组件外的工具模块调用，传入已翻译好的文案）
 */
export function showGlobalToast(message, { type = '', duration = 10000 } = {}) {
    if (globalToast) {
        globalToast.show({ message, type, duration })
    }
}

export function setTFunction(t) {
    if (!t) return
    tFunc = t
    tFuncReady = true
    pendingTranslations.forEach(({ key, params, resolve }) => {
        resolve(tFunc(key, params))
    })
    pendingTranslations.length = 0
}

/**
 * 异步翻译函数，返回 Promise<string>
 */
export function translate(key, params) {
    return new Promise((resolve) => {
        if (tFuncReady && tFunc) {
            resolve(tFunc(key, params))
        } else {
            // tFunc 未就绪，入队等待
            pendingTranslations.push({ key, params, resolve })
        }
    })
}

function showToast(messageKey) {
    translate(messageKey)
        .then((message) => {
            const now = Date.now()
            if (message !== lastToastMessage || now - lastToastTime > TOAST_INTERVAL) {
                lastToastMessage = message
                lastToastTime = now

                if (globalToast) {
                    globalToast.show({
                        message,
                        type: 'error',
                        duration: 2000,
                    })
                }
            }
        })
        .catch((error) => {
            console.error('Toast显示失败:', error)
        })
}

function safeGetCode(error) {
    try {
        const code = typeof error?.code !== 'undefined' ? error.code : error?.response?.status
        return Number(code ?? -1)
    } catch {
        return -1
    }
}

function getUnauthorizedMessageKey(error) {
    return error.msg || 'authentication_expired'
}

async function handleUnauthorizedLogout(error) {
    if (unauthorizedLogoutHandling) return

    unauthorizedLogoutHandling = true

    try {
        showToast(getUnauthorizedMessageKey(error))
        await forceLogoutToLogin()
    } finally {
        setTimeout(() => {
            unauthorizedLogoutHandling = false
        }, 1000)
    }
}
export function handleResponseError(error, config) {
    // 带上请求方法和地址，否则 401 日志只有响应体，看不出是哪个接口打的
    const requestLabel = config
        ? `${String(config.method || 'get').toUpperCase()} ${config.baseURL || ''}${config.url || ''}`
        : '<unknown request>'
    console.error('[ handleResponseError ] >', requestLabel, error)

    const code = safeGetCode(error)

    // 切换账号时会用候选 token 主动探测登录状态。该请求的 401 由切号页
    // 跳转到 ReverifyAccount 处理，避免这里同时强退造成重复导航。
    if (code === 401 && config?.skipUnauthorizedLogout) return

    // 退出登录过程中各页面残留的轮询/在途请求会陆续返回 401，
    // 此时再走一次强退会重复 reset 到登录页（iOS 上表现为登录页闪两次）
    if (code === 401 && isLoggingOut()) return

    if (code === 401) {
        handleUnauthorizedLogout(error).catch((logoutError) => {
            console.error('401强制退出失败:', logoutError)
            unauthorizedLogoutHandling = false
            forceLogoutToLogin()
        })
    }
}
