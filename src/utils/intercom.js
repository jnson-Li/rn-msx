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

const syncLanguage = async () => {
    try {
        const appLang = i18n.language || 'en'
        const intercomLang = APP_LANG_TO_INTERCOM[appLang] || 'en'
        await Intercom.updateUser({ languageOverride: intercomLang })
    } catch (e) {
        console.warn('[intercom] syncLanguage failed:', e)
    }
}

let isIntercomBooted = false
let isIntercomAutoConfigDone = false
let presentingPromise = null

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

const bootIntercom = async (token) => {
    if (!token) return

    try {
        const isJwtLike = token.split('.').length === 3
        if (isJwtLike) {
            await Intercom.setUserJwt(token)
        } else {
            await Intercom.setUserHash(token)
        }

        const state = store.getState()
        const userId =
            state?.user?.userInfo?.id || state?.user?.userInfo?.email || state?.auth?.userId
        if (userId) {
            await Intercom.loginUserWithUserAttributes({ userId: String(userId) })
            isIntercomBooted = true
        } else {
            if (!isIntercomBooted) {
                await Intercom.loginUnidentifiedUser()
                isIntercomBooted = true
            }
        }
        await syncLanguage()
    } catch (error) {
        console.error('[intercom] bootIntercom failed:', error)
    }
}

/**
 * 点击客服时调用：每次都从后端请求最新 token，然后打开面板
 */
export const showCustomerService = async () => {
    if (presentingPromise) return presentingPromise

    presentingPromise = (async () => {
        await ensureIntercomAutoConfigured()

        try {
            // 每次都请求最新 token
            const token = await fetchAndCacheToken()

            // token 更新后需要重新登录 Intercom 会话
            if (isIntercomBooted) {
                isIntercomBooted = false
                try {
                    await Intercom.logout()
                } catch {}
            }

            if (token) {
                await bootIntercom(token)
            }

            // 兜底匿名
            if (!isIntercomBooted) {
                await Intercom.loginUnidentifiedUser()
                isIntercomBooted = true
                await syncLanguage()
            }
        } catch (error) {
            console.warn('[intercom] ensure session failed:', error)
        }

        try {
            await Intercom.presentSpace('MESSAGES')
        } catch (error) {
            console.error('[intercom] showCustomerService failed:', error)
        }
    })()

    try {
        await presentingPromise
    } finally {
        presentingPromise = null
    }
}
