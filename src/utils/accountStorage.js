import AsyncStorage from '@react-native-async-storage/async-storage'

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
        passwordHash: typeof account?.passwordHash === 'string' ? account.passwordHash : '',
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
        return parsed.reduce((accounts, item) => {
            const account = sanitizeAccount(item)
            if (!account || seen.has(account.email)) return accounts
            seen.add(account.email)
            accounts.push(account)
            return accounts
        }, [])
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

export const saveAuthenticatedAccount = async ({ email, token, passwordHash, profile }) => {
    const normalizedEmail = normalizeEmail(profile?.email || email)
    if (!normalizedEmail || !token) return null

    const accounts = await getSavedAccounts()
    const existing = accounts.find((item) => item.email === normalizedEmail)
    const nextAccount = sanitizeAccount({
        ...existing,
        email: normalizedEmail,
        token,
        passwordHash: passwordHash || existing?.passwordHash || '',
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

export const getAccountDisplayName = (account) => {
    if (account?.name) return account.name
    const emailName = String(account?.email || '').split('@')[0]
    return emailName || '--'
}
