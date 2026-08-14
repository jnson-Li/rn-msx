import AsyncStorage from '@react-native-async-storage/async-storage'
import { sanitizeLocalPasswordVerifier } from '@/utils/passwordVerifier'

export const SAVED_ACCOUNTS_STORAGE_KEY = 'saved_accounts_v1'

const normalizeEmail = (email) =>
    String(email || '')
        .replace(/\s+/g, '')
        .toLowerCase()

const sanitizeAccount = (account) => {
    const email = normalizeEmail(account?.email)
    const token = typeof account?.token === 'string' ? account.token : ''

    if (!email || !token) return null

    return {
        email,
        token,
        passwordVerifier: sanitizeLocalPasswordVerifier(account?.passwordVerifier),
        name: typeof account?.name === 'string' ? account.name : '',
        avatar: typeof account?.avatar === 'string' ? account.avatar : '',
        updatedAt: Number(account?.updatedAt) || Date.now(),
    }
}

export const getSavedAccounts = async () => {
    try {
        const raw = await AsyncStorage.getItem(SAVED_ACCOUNTS_STORAGE_KEY)
        const parsed = raw ? JSON.parse(raw) : []
        if (!Array.isArray(parsed)) return []

        const seen = new Set()
        const accounts = parsed.reduce((result, item) => {
            const account = sanitizeAccount(item)
            if (!account || seen.has(account.email)) return result
            seen.add(account.email)
            result.push(account)
            return result
        }, [])

        // v1 曾保存可快速暴力破解的 MD5 值。首次读取时立即重写，
        // 保留账号和 token，但彻底移除旧 passwordHash，不做弱算法降级。
        if (
            parsed.some((item) => Object.prototype.hasOwnProperty.call(item || {}, 'passwordHash'))
        ) {
            await AsyncStorage.setItem(SAVED_ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts))
        }

        return accounts
    } catch (error) {
        console.error('[accountStorage] read accounts failed:', error)
        return []
    }
}

export const setSavedAccounts = async (accounts) => {
    const sanitized = Array.isArray(accounts) ? accounts.map(sanitizeAccount).filter(Boolean) : []
    await AsyncStorage.setItem(SAVED_ACCOUNTS_STORAGE_KEY, JSON.stringify(sanitized))
    return sanitized
}

export const saveAuthenticatedAccount = async ({ email, token, passwordVerifier, profile }) => {
    const normalizedEmail = normalizeEmail(profile?.email || email)
    if (!normalizedEmail || !token) return null

    const accounts = await getSavedAccounts()
    const existing = accounts.find((item) => item.email === normalizedEmail)
    const nextAccount = sanitizeAccount({
        ...existing,
        email: normalizedEmail,
        token,
        passwordVerifier: passwordVerifier || existing?.passwordVerifier || null,
        name: profile?.preference?.nickname || existing?.name || '',
        avatar: profile?.preference?.avatar || existing?.avatar || '',
        updatedAt: Date.now(),
    })

    const nextAccounts = [nextAccount, ...accounts.filter((item) => item.email !== normalizedEmail)]
    await setSavedAccounts(nextAccounts)
    return nextAccount
}

export const getSavedAccount = async (email) => {
    const normalizedEmail = normalizeEmail(email)
    const accounts = await getSavedAccounts()
    return accounts.find((item) => item.email === normalizedEmail) || null
}

export const removeSavedAccount = async (email) => {
    const normalizedEmail = normalizeEmail(email)
    const accounts = await getSavedAccounts()
    const nextAccounts = accounts.filter((item) => item.email !== normalizedEmail)
    await setSavedAccounts(nextAccounts)
    return nextAccounts
}

export const updateSavedAccountPasswordVerifier = async (email, passwordVerifier) => {
    const normalizedEmail = normalizeEmail(email)
    const accounts = await getSavedAccounts()
    const nextAccounts = accounts.map((account) =>
        account.email === normalizedEmail
            ? {
                  ...account,
                  passwordVerifier: sanitizeLocalPasswordVerifier(passwordVerifier),
                  updatedAt: Date.now(),
              }
            : account,
    )
    await setSavedAccounts(nextAccounts)
    return nextAccounts.find((account) => account.email === normalizedEmail) || null
}

export const getAccountDisplayName = (account) => {
    if (account?.name) return account.name
    const emailName = String(account?.email || '').split('@')[0]
    return emailName || '--'
}
