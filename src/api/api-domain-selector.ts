import AsyncStorage from '@react-native-async-storage/async-storage'
import axios from 'axios'

const DEFAULT_API_URL = process.env.EXPO_PUBLIC_VITE_API_PATH || ''
const PROD_API_URL = 'https://api9528mystks.mystonks.org'
const INSPECT_PATH = '/api/v1/base/inspect'
const CACHE_KEY = 'api_domain_selector_cache'
const CACHE_TTL_MS = 5 * 60 * 60 * 1000
const INSPECT_TIMEOUT_MS = 5000
const TIMEOUT_RESELECT_THRESHOLD = 3

const PRODUCTION_DOMAIN_POOL = [
    'https://api1.fluxarazenqiopulseva.mobi',
    'https://api2.nexlyravortixlumora.tech',
    'https://api3.orbitexnovaraechoza.site',
]

const PRODUCTION_WEBVIEW_DOMAIN_POOL = [
    'https://app1.fluxarazenqiopulseva.mobi',
    'https://app2.nexlyravortixlumora.tech',
    'https://app3.orbitexnovaraechoza.site',
]

type CachedApiDomain = {
    baseURL: string
    updatedAt: number
}

let selectedBaseURL = ''
let selectingPromise: Promise<string> | null = null
let consecutiveTimeoutCount = 0

const normalizeBaseURL = (value: string) => value.replace(/\/+$/, '')

const isProductionApi = () => normalizeBaseURL(DEFAULT_API_URL) === PROD_API_URL

const getFallbackBaseURL = () =>
    isProductionApi() ? PRODUCTION_DOMAIN_POOL[0] : normalizeBaseURL(DEFAULT_API_URL)

const isCacheValid = (cache: CachedApiDomain | null) =>
    !!cache?.baseURL && Date.now() - cache.updatedAt < CACHE_TTL_MS

const readCachedDomain = async () => {
    try {
        const raw = await AsyncStorage.getItem(CACHE_KEY)
        if (!raw) return null

        return JSON.parse(raw) as CachedApiDomain
    } catch {
        return null
    }
}

const writeCachedDomain = async (baseURL: string) => {
    try {
        await AsyncStorage.setItem(
            CACHE_KEY,
            JSON.stringify({
                baseURL,
                updatedAt: Date.now(),
            }),
        )
    } catch (error) {
        console.warn('[api-domain-selector] write cache failed:', error)
    }
}

const inspectDomain = async (baseURL: string) => {
    const startedAt = Date.now()

    const response = await axios.get(`${baseURL}${INSPECT_PATH}`, {
        timeout: INSPECT_TIMEOUT_MS,
        headers: {
            'Cache-Control': 'no-cache',
        },
    })
    return {
        baseURL,
        latency: Date.now() - startedAt,
    }
}

const selectFastestDomain = async () => {
    const results = await Promise.allSettled(PRODUCTION_DOMAIN_POOL.map(inspectDomain))
    const fastest = results
        .filter((result): result is PromiseFulfilledResult<{ baseURL: string; latency: number }> =>
            Boolean(result && result.status === 'fulfilled'),
        )
        .map((result) => result.value)
        .sort((a, b) => a.latency - b.latency)[0]

    return fastest?.baseURL || PRODUCTION_DOMAIN_POOL[0]
}

export const selectApiDomain = async ({ force = false } = {}) => {
    if (!isProductionApi()) {
        selectedBaseURL = normalizeBaseURL(DEFAULT_API_URL)
        return selectedBaseURL
    }

    if (!force && selectedBaseURL) {
        return selectedBaseURL
    }

    if (selectingPromise) {
        return selectingPromise
    }

    selectingPromise = (async () => {
        if (!force) {
            const cached = await readCachedDomain()
            if (isCacheValid(cached)) {
                selectedBaseURL = cached?.baseURL || getFallbackBaseURL()
                return selectedBaseURL
            }
        }

        const fastestBaseURL = await selectFastestDomain()
        selectedBaseURL = fastestBaseURL
        consecutiveTimeoutCount = 0
        await writeCachedDomain(fastestBaseURL)

        return fastestBaseURL
    })().finally(() => {
        selectingPromise = null
    })

    return selectingPromise
}

export const getActiveApiBaseURL = async () => {
    if (!isProductionApi()) {
        return normalizeBaseURL(DEFAULT_API_URL)
    }

    return selectedBaseURL || selectApiDomain()
}

export const getWebViewBaseURLForApiBaseURL = (baseURL: string) => {
    const normalizedBaseURL = normalizeBaseURL(baseURL)
    const domainIndex = PRODUCTION_DOMAIN_POOL.findIndex(
        (domain) => normalizeBaseURL(domain) === normalizedBaseURL,
    )

    return domainIndex >= 0
        ? PRODUCTION_WEBVIEW_DOMAIN_POOL[domainIndex]
        : PRODUCTION_WEBVIEW_DOMAIN_POOL[0]
}

export const getActiveWebViewBaseURL = async (fallbackBaseURL = '') => {
    if (!isProductionApi()) {
        return normalizeBaseURL(fallbackBaseURL)
    }

    const activeApiBaseURL = await getActiveApiBaseURL()
    return getWebViewBaseURLForApiBaseURL(activeApiBaseURL)
}

export const bootstrapApiDomain = () => {
    selectApiDomain().catch((error) => {
        console.warn('[api-domain-selector] bootstrap failed:', error)
        selectedBaseURL = getFallbackBaseURL()
    })
}

export const resetApiDomainTimeoutCount = (baseURL?: string) => {
    if (!baseURL || normalizeBaseURL(baseURL) === selectedBaseURL) {
        consecutiveTimeoutCount = 0
    }
}

export const reportApiDomainTimeout = (baseURL?: string) => {
    if (!isProductionApi()) return
    if (baseURL && normalizeBaseURL(baseURL) !== selectedBaseURL) return

    consecutiveTimeoutCount += 1

    if (consecutiveTimeoutCount >= TIMEOUT_RESELECT_THRESHOLD) {
        consecutiveTimeoutCount = 0
        selectedBaseURL = ''
        selectApiDomain({ force: true }).catch((error) => {
            console.warn('[api-domain-selector] reselect failed:', error)
            selectedBaseURL = getFallbackBaseURL()
        })
    }
}

export const isApiTimeoutError = (error: unknown) => {
    const err = error as { code?: string; message?: string }
    const message = String(err?.message || '').toLowerCase()

    return err?.code === 'ECONNABORTED' || message.includes('timeout')
}
