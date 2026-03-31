import AsyncStorage from '@react-native-async-storage/async-storage'
import Intercom from '@intercom/intercom-react-native'
import { appStore as store } from '@/store'
import { getServiceToken as fetchServiceToken } from '@/api/auth'

const SERVICE_TOKEN_STORAGE_KEY = 'intercom_service_token'
const EXPIRY_MS = 20 * 60 * 60 * 1000 // 20 小时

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

const getStoredServiceToken = async () => {
    try {
        const raw = await AsyncStorage.getItem(SERVICE_TOKEN_STORAGE_KEY)
        if (!raw) return null
        return JSON.parse(raw)
    } catch {
        return null
    }
}

export const clearServiceToken = async () => {
    try {
        await ensureIntercomAutoConfigured()
        await AsyncStorage.removeItem(SERVICE_TOKEN_STORAGE_KEY)
        isIntercomBooted = false
        await Intercom.logout()
    } catch (e) {
        console.warn('[intercom] clearServiceToken failed:', e)
    }
}

export const setupIntercomOnLogin = async () => {
    try {
        await ensureIntercomAutoConfigured()
        await AsyncStorage.removeItem(SERVICE_TOKEN_STORAGE_KEY)
        isIntercomBooted = false
        await Intercom.logout()
    } catch (error) {
        console.warn('[intercom] reset session on login failed:', error)
    }

    try {
        const token = await getOrRefreshServiceToken()
        if (token) {
            await bootOrUpdateIntercom(token)
            return
        }

        await Intercom.loginUnidentifiedUser()
        isIntercomBooted = true
    } catch (error) {
        console.warn('[intercom] setup on login failed:', error)
    }
}

const storeServiceToken = async (token) => {
    if (!token) return
    try {
        const data = {
            token,
            expiresAt: Date.now() + EXPIRY_MS,
        }
        await AsyncStorage.setItem(SERVICE_TOKEN_STORAGE_KEY, JSON.stringify(data))
    } catch (e) {
        console.warn('[intercom] storeServiceToken failed:', e)
    }
}

export const isServiceTokenExpired = async () => {
    const stored = await getStoredServiceToken()
    if (!stored?.token || !stored?.expiresAt) return true
    return Date.now() >= stored.expiresAt
}

export const getOrRefreshServiceToken = async () => {
    const stored = await getStoredServiceToken()
    if (stored?.token && stored?.expiresAt && Date.now() < stored.expiresAt) {
        return stored.token
    }

    try {
        const res = await fetchServiceToken()
        const token = typeof res?.data === 'string' ? res.data : res?.data?.token
        if (token) {
            await storeServiceToken(token)
            return token
        }
    } catch (e) {
        console.warn('[intercom] getServiceToken failed:', e)
    }
    return null
}

const bootOrUpdateIntercom = async (intercomJwt) => {
    if (!intercomJwt) return

    try {
        const isJwtLike = intercomJwt.split('.').length === 3
        if (isJwtLike) {
            await Intercom.setUserJwt(intercomJwt)
        } else {
            await Intercom.setUserHash(intercomJwt)
        }

        const state = store.getState()
        const userId =
            state?.user?.userInfo?.id || state?.user?.userInfo?.email || state?.auth?.userId
        if (userId) {
            await Intercom.loginUserWithUserAttributes({ userId: String(userId) })
            isIntercomBooted = true
        } else {
            console.warn('[intercom] 获取到了 Token，但缺失 userId，只能作为匿名访客启动')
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

    const token = await getOrRefreshServiceToken()
    if (token) {
        await bootOrUpdateIntercom(token)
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
