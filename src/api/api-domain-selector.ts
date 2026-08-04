import AsyncStorage from '@react-native-async-storage/async-storage'
import axios from 'axios'

const API_ENV_FLAG_URL = process.env.EXPO_PUBLIC_VITE_API_PATH || ''
const WEBVIEW_ENV_FLAG_URL = process.env.EXPO_PUBLIC_XCARD_API || ''
const PROD_API_URL = 'https://x.msx.com/'
const INSPECT_PATH = '/api/v1/base/inspect'
const CACHE_KEY = 'api_domain_selector_cache'
const CACHE_TTL_MS = 5 * 60 * 60 * 1000
const INSPECT_TIMEOUT_MS = 5000
const TIMEOUT_RESELECT_THRESHOLD = 3
const KLINE_WEBSOCKET_PATH = '/api/v1/ws/kline'
// 合约 WS v2 的连接 path（host 仍走域名选择器）。如后端实际 path 不同，仅改此常量即可。
const CONTRACT_V2_WEBSOCKET_PATH = '/api/v1/futures/ws'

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
// 用于运营位正式 H5 外链的免翻墙域名选择，避免点击时重复测速。
let productionWebViewSelectingPromise: Promise<string> | null = null
let consecutiveTimeoutCount = 0

const normalizeBaseURL = (value: string) => value.replace(/\/+$/, '')

const isProductionApi = () => normalizeBaseURL(API_ENV_FLAG_URL) === normalizeBaseURL(PROD_API_URL)

/**
 * 是否连的正式环境。以 API 域名判断，不看 EXPO_PUBLIC_APP_VARIANT：
 * production / production-android / preview-pro 三个 profile 都指向正式域名，
 * 按 variant 名判断会漏掉后两个（正式 WAF 会 403）。
 */
export const isProductionApiEnv = () => isProductionApi()

const isProductionWebViewDomain = (baseURL: string) => {
    const normalizedBaseURL = normalizeBaseURL(baseURL)
    return PRODUCTION_WEBVIEW_DOMAIN_POOL.some(
        (domain) => normalizeBaseURL(domain) === normalizedBaseURL,
    )
}

const getFallbackBaseURL = () =>
    isProductionApi() ? PRODUCTION_WEBVIEW_DOMAIN_POOL[0] : normalizeBaseURL(API_ENV_FLAG_URL)

const isCacheValid = (cache: CachedApiDomain | null) => {
    if (!cache?.baseURL || Date.now() - cache.updatedAt >= CACHE_TTL_MS) {
        return false
    }

    return !isProductionApi() || isProductionWebViewDomain(cache.baseURL)
}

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
    const results = await Promise.allSettled(PRODUCTION_WEBVIEW_DOMAIN_POOL.map(inspectDomain))
    const fastest = results
        .filter((result): result is PromiseFulfilledResult<{ baseURL: string; latency: number }> =>
            Boolean(result && result.status === 'fulfilled'),
        )
        .map((result) => result.value)
        .sort((a, b) => a.latency - b.latency)[0]

    return fastest?.baseURL || PRODUCTION_WEBVIEW_DOMAIN_POOL[0]
}

export const selectApiDomain = async ({ force = false } = {}) => {
    if (!isProductionApi()) {
        selectedBaseURL = normalizeBaseURL(API_ENV_FLAG_URL)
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
        return normalizeBaseURL(API_ENV_FLAG_URL)
    }

    return selectedBaseURL || selectApiDomain()
}

export const getWebViewBaseURLForApiBaseURL = (baseURL: string) => {
    const normalizedBaseURL = normalizeBaseURL(baseURL)
    return (
        PRODUCTION_WEBVIEW_DOMAIN_POOL.find(
            (domain) => normalizeBaseURL(domain) === normalizedBaseURL,
        ) || PRODUCTION_WEBVIEW_DOMAIN_POOL[0]
    )
}

export const getActiveWebViewBaseURL = async () => {
    if (!isProductionApi()) {
        return normalizeBaseURL(WEBVIEW_ENV_FLAG_URL || API_ENV_FLAG_URL)
    }

    const activeApiBaseURL = await getActiveApiBaseURL()
    return getWebViewBaseURLForApiBaseURL(activeApiBaseURL)
}

export const getProductionAccessibleWebViewBaseURL = async () => {
    if (selectedBaseURL && isProductionWebViewDomain(selectedBaseURL)) {
        return selectedBaseURL
    }

    if (isProductionApi()) {
        if (selectingPromise) {
            const activeBaseURL = await selectingPromise
            return getWebViewBaseURLForApiBaseURL(activeBaseURL)
        }

        const activeApiBaseURL = await getActiveApiBaseURL()
        return getWebViewBaseURLForApiBaseURL(activeApiBaseURL)
    }

    const cached = await readCachedDomain()
    if (cached?.baseURL && isProductionWebViewDomain(cached.baseURL)) {
        selectedBaseURL = cached.baseURL
        return cached.baseURL
    }

    if (productionWebViewSelectingPromise) {
        return productionWebViewSelectingPromise
    }

    productionWebViewSelectingPromise = (async () => {
        const fastestBaseURL = await selectFastestDomain()
        selectedBaseURL = fastestBaseURL
        await writeCachedDomain(fastestBaseURL)

        return fastestBaseURL
    })().finally(() => {
        productionWebViewSelectingPromise = null
    })

    return productionWebViewSelectingPromise
}

export const getWebSocketBaseURLForApiBaseURL = (baseURL: string) => {
    const normalizedBaseURL = normalizeBaseURL(baseURL)

    if (normalizedBaseURL.startsWith('wss://') || normalizedBaseURL.startsWith('ws://')) {
        return normalizedBaseURL
    }

    return normalizedBaseURL.replace(/^https:\/\//, 'wss://').replace(/^http:\/\//, 'ws://')
}

export const getActiveWebSocketBaseURL = async () => {
    const activeApiBaseURL = await getActiveApiBaseURL()
    return getWebSocketBaseURLForApiBaseURL(activeApiBaseURL)
}

export const getActiveKlineWebSocketURL = async (attempt = 0) => {
    const activeWebSocketBaseURL = await getActiveWebSocketBaseURL()
    return `${activeWebSocketBaseURL}${KLINE_WEBSOCKET_PATH}?t=${attempt}`
}

export const getActiveContractV2WebSocketURL = async (attempt = 0) => {
    const activeWebSocketBaseURL = await getActiveWebSocketBaseURL()
    return `${activeWebSocketBaseURL}${CONTRACT_V2_WEBSOCKET_PATH}?t=${attempt}`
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
