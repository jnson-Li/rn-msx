import AsyncStorage from '@react-native-async-storage/async-storage'
import Intercom from '@intercom/intercom-react-native'
import { appStore as store } from '@/store'
import { getServiceToken as fetchServiceToken } from '@/api/auth'

const TOKEN_STORAGE_KEY = 'intercom_service_token'
const TOKEN_TTL_MS = 20 * 60 * 60 * 1000 // 20 小时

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
        if (!raw) return null
        const { token, expiresAt } = JSON.parse(raw)
        if (token && expiresAt && Date.now() < expiresAt) return token
    } catch {}
    return null
}

const writeCachedToken = async (token) => {
    try {
        await AsyncStorage.setItem(
            TOKEN_STORAGE_KEY,
            JSON.stringify({ token, expiresAt: Date.now() + TOKEN_TTL_MS }),
        )
    } catch {}
}

const getServiceToken = async () => {
    const cached = await readCachedToken()
    if (cached) return cached

    // 缓存过期或不存在，重置 Intercom 会话
    if (isIntercomBooted) {
        isIntercomBooted = false
        try { await Intercom.logout() } catch {}
    }

    try {
        const res = await fetchServiceToken()
        const token = typeof res?.data === 'string' ? res.data : res?.data?.token
        if (token) {
            await writeCachedToken(token)
            return token
        }
    } catch (e) {
        console.warn('[intercom] getServiceToken failed:', e)
    }
    return null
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
    } catch (error) {
        console.error('[intercom] bootIntercom failed:', error)
    }
}

const ensureIntercomSession = async () => {
    if (isIntercomBooted) return

    const token = await getServiceToken()
    if (token) {
        await bootIntercom(token)
        if (isIntercomBooted) return
    }

    await Intercom.loginUnidentifiedUser()
    isIntercomBooted = true
}

export const showCustomerService = async () => {
    if (presentingPromise) return presentingPromise

    presentingPromise = (async () => {
        await ensureIntercomAutoConfigured()
        try {
            await ensureIntercomSession()
        } catch (error) {
            console.warn('[intercom] ensure session failed, fallback to present only:', error)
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
