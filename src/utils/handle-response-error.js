import { forceLogoutToLogin } from '@/utils/logout'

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
export function handleResponseError(error) {
    console.error('[ handleResponseError ] >', error)

    const code = safeGetCode(error)

    if (code === 401) {
        handleUnauthorizedLogout(error).catch((logoutError) => {
            console.error('401强制退出失败:', logoutError)
            unauthorizedLogoutHandling = false
            forceLogoutToLogin()
        })
    }
}
