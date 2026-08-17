import AsyncStorage from '@react-native-async-storage/async-storage'

export const SAVED_ACCOUNTS_STORAGE_KEY = 'saved_accounts_v1'

let accountMutationQueue = Promise.resolve()

const enqueueAccountMutation = (mutation) => {
    const result = accountMutationQueue.then(mutation, mutation)
    accountMutationQueue = result.then(
        () => undefined,
        () => undefined,
    )
    return result
}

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

        // 旧版本保存过本地密码校验材料。首次读取时立即重写，
        // 只保留账号 token 与展示资料。
        if (
            parsed.some(
                (item) =>
                    Object.prototype.hasOwnProperty.call(item || {}, 'passwordHash') ||
                    Object.prototype.hasOwnProperty.call(item || {}, 'passwordVerifier'),
            )
        ) {
            await AsyncStorage.setItem(SAVED_ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts))
        }

        return accounts
    } catch (error) {
        console.error('[accountStorage] read accounts failed:', error)
        return []
    }
}

const writeSavedAccounts = async (accounts) => {
    const sanitized = Array.isArray(accounts) ? accounts.map(sanitizeAccount).filter(Boolean) : []
    await AsyncStorage.setItem(SAVED_ACCOUNTS_STORAGE_KEY, JSON.stringify(sanitized))
    return sanitized
}

export const setSavedAccounts = (accounts) =>
    enqueueAccountMutation(() => writeSavedAccounts(accounts))

export const saveAuthenticatedAccount = ({ email, token, profile }) =>
    enqueueAccountMutation(async () => {
        const requestedEmail = normalizeEmail(email)
        const profileEmail = normalizeEmail(profile?.email)

        if (requestedEmail && profileEmail && requestedEmail !== profileEmail) {
            throw new Error('Authenticated profile does not match the requested account')
        }

        const normalizedEmail = profileEmail || requestedEmail
        if (!normalizedEmail || !token) return null

        const accounts = await getSavedAccounts()
        const existing = accounts.find((item) => item.email === normalizedEmail)
        const nextAccount = sanitizeAccount({
            ...existing,
            email: normalizedEmail,
            token,
            name: profile?.preference?.nickname || existing?.name || '',
            avatar: profile?.preference?.avatar || existing?.avatar || '',
            updatedAt: Date.now(),
        })

        const nextAccounts = [
            nextAccount,
            ...accounts.filter((item) => item.email !== normalizedEmail),
        ]
        await writeSavedAccounts(nextAccounts)
        return nextAccount
    })

export const getSavedAccount = async (email) => {
    const normalizedEmail = normalizeEmail(email)
    const accounts = await getSavedAccounts()
    return accounts.find((item) => item.email === normalizedEmail) || null
}

export const removeSavedAccount = (email) =>
    enqueueAccountMutation(async () => {
        const normalizedEmail = normalizeEmail(email)
        const accounts = await getSavedAccounts()
        const nextAccounts = accounts.filter((item) => item.email !== normalizedEmail)
        await writeSavedAccounts(nextAccounts)
        return nextAccounts
    })

export const getAccountDisplayName = (account) => {
    if (account?.name) return account.name
    const emailName = String(account?.email || '').split('@')[0]
    return emailName || '--'
}
