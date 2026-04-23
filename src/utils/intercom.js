import AsyncStorage from '@react-native-async-storage/async-storage'
import Intercom from '@intercom/intercom-react-native'
import { appStore as store } from '@/store'
import { getServiceToken as fetchServiceToken } from '@/api/auth'
import i18n from '@/utils/i18n'

const TOKEN_STORAGE_KEY = 'intercom_service_token'

const APP_LANG_TO_INTERCOM = {
    en: 'en',
    zh: 'zh-CN',
    zh_TW: 'zh-TW',
    ru: 'ru',
    ja: 'ja',
    ko: 'ko',
    pt: 'pt',
    es: 'es',
}

const timeIt = async (label, fn) => {
    const start = Date.now()
    try {
        return await fn()
    } finally {
        console.log(`[intercom][timing] ${label}: ${Date.now() - start}ms`)
    }
}

// Intercom 侧当前"已同步"的语言。只有与目标语言不一致时才真的调用 updateUser，
// 避免每次点击都花 ~1.4s 在一次无意义的语言同步上。
let lastSyncedLang = null

const syncLanguage = async () => {
    try {
        const appLang = i18n.language || 'en'
        const intercomLang = APP_LANG_TO_INTERCOM[appLang] || 'en'
        if (lastSyncedLang === intercomLang) return
        await Intercom.updateUser({ languageOverride: intercomLang })
        lastSyncedLang = intercomLang
    } catch (e) {
        console.warn('[intercom] syncLanguage failed:', e)
    }
}

let isIntercomBooted = false
let isIntercomAutoConfigDone = false
let presentingPromise = null
// 记录当前已 login 的 Intercom user。token 刷新时如果 userId 未变，
// 只需 setUserJwt 更新凭证，无需 logout + 重新 login —— 这样 Intercom 侧
// 的 languageOverride 等用户属性得以保留，lastSyncedLang 记忆也能生效。
let lastBootedUserId = null

const ensureIntercomAutoConfigured = async () => {
    if (isIntercomAutoConfigDone) return
    try {
        await Intercom.setInAppMessageVisibility('GONE')
        await Intercom.setLauncherVisibility('GONE')
        isIntercomAutoConfigDone = true
    } catch (error) {
        console.warn('[intercom] auto config failed:', error)
    }
}

export const clearServiceToken = async () => {
    try {
        await ensureIntercomAutoConfigured()
        await AsyncStorage.removeItem(TOKEN_STORAGE_KEY)
        isIntercomBooted = false
        lastBootedUserId = null
        lastSyncedLang = null
        await Intercom.logout()
    } catch (e) {
        console.warn('[intercom] clearServiceToken failed:', e)
    }
}

const readCachedToken = async () => {
    try {
        const raw = await AsyncStorage.getItem(TOKEN_STORAGE_KEY)
        if (raw) return raw
    } catch {}
    return null
}

const writeCachedToken = async (token) => {
    try {
        await AsyncStorage.setItem(TOKEN_STORAGE_KEY, token)
    } catch {}
}

const fetchAndCacheToken = async () => {
    try {
        const res = await fetchServiceToken()
        const token = typeof res?.data === 'string' ? res.data : res?.data?.token
        if (token) {
            await writeCachedToken(token)
            return token
        }
    } catch (e) {
        console.warn('[intercom] fetchServiceToken failed:', e)
    }
    return null
}

const bootIntercom = async (token) => {
    if (!token) return

    try {
        const state = store.getState()
        const userId = String(
            state?.user?.userInfo?.id ||
                state?.user?.userInfo?.email ||
                state?.auth?.userId ||
                '',
        )

        // 先更新凭证。setUserJwt/setUserHash 只刷新当前会话的 token，
        // 不会清除 Intercom 侧的用户属性（包括 languageOverride）。
        const isJwtLike = token.split('.').length === 3
        if (isJwtLike) {
            await timeIt('setUserJwt', () => Intercom.setUserJwt(token))
        } else {
            await timeIt('setUserHash', () => Intercom.setUserHash(token))
        }

        // 账号切换时才需要 logout + 重新 login，此时用户属性会被清空
        if (isIntercomBooted && lastBootedUserId !== userId) {
            try {
                await timeIt('Intercom.logout(switch user)', () => Intercom.logout())
            } catch {}
            isIntercomBooted = false
            lastBootedUserId = null
            lastSyncedLang = null
        }

        if (!isIntercomBooted) {
            if (userId) {
                await timeIt('loginUserWithUserAttributes', () =>
                    Intercom.loginUserWithUserAttributes({ userId }),
                )
            } else {
                await timeIt('loginUnidentifiedUser', () => Intercom.loginUnidentifiedUser())
            }
            isIntercomBooted = true
            lastBootedUserId = userId
        }

        // 语言必须在 presentSpace 前同步完成，否则本次会话 UI 会是旧语言。
        // lastSyncedLang 已做去重：语言未变时直接 no-op（~0ms）。
        await timeIt('syncLanguage', () => syncLanguage())
    } catch (error) {
        console.error('[intercom] bootIntercom failed:', error)
    }
}

/**
 * 进项目时调用：已登录则预请求 token 并缓存，不影响 UI
 */
export const preloadServiceToken = async () => {
    const state = store.getState()
    if (!state?.user?.isLoggedIn) return

    const cached = await readCachedToken()
    if (cached) return

    await fetchAndCacheToken()
}

/**
 * 点击客服时调用：每次都从后端请求最新 token，然后打开面板
 */
export const showCustomerService = async () => {
    if (presentingPromise) return presentingPromise

    presentingPromise = (async () => {
        const total = Date.now()
        console.log('[intercom][timing] ---- showCustomerService start ----')

        await timeIt('ensureIntercomAutoConfigured', () => ensureIntercomAutoConfigured())

        try {
            // 业务约定：每次都请求最新 token（会话 token 失效较快）
            const token = await timeIt('fetchAndCacheToken', () => fetchAndCacheToken())

            if (token) {
                // bootIntercom 内部会处理：
                // - 相同用户仅 setUserJwt 刷新凭证（~1ms），无需 logout + 重新 login
                // - 切换账号时 logout 并重新 login
                // - 阻塞式同步语言（已做 memo，语言未变时跳过）
                await timeIt('bootIntercom(total)', () => bootIntercom(token))
            }

            // 兜底：token 获取失败时仍以匿名用户打开客服
            if (!isIntercomBooted) {
                await timeIt('fallback loginUnidentifiedUser', () =>
                    Intercom.loginUnidentifiedUser(),
                )
                isIntercomBooted = true
                lastBootedUserId = null
                await timeIt('fallback syncLanguage', () => syncLanguage())
            }
        } catch (error) {
            console.warn('[intercom] ensure session failed:', error)
        }

        try {
            await timeIt('presentSpace(MESSAGES)', () => Intercom.presentSpace('MESSAGES'))
        } catch (error) {
            console.error('[intercom] showCustomerService failed:', error)
        }

        console.log(
            `[intercom][timing] ---- showCustomerService done in ${Date.now() - total}ms ----`,
        )
    })()

    try {
        await presentingPromise
    } finally {
        presentingPromise = null
    }
}
