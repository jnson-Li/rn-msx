import axios from 'axios'
import { isProductionApiEnv } from '@/api/api-domain-selector'

const PROBE_TIMEOUT_MS = 5000

const QUANTPIC_HOST = 'agent.quantpic.com'

const QUANTPIC_MIRROR_RULE = {
    pool: ['https://agent.msxrvwu.click', 'https://agent.msxqyzt.click'],
    selected: '',
    selectingPromise: null,
}

/** 正式免翻墙下，WebGame 开放平台接口（原 x.msx.com）镜像 */
const OPEN_API_MIRROR_RULE = {
    pool: ['https://app1.msxzcun.click', 'https://app1.testmsxkk888.click'],
    selected: '',
    selectingPromise: null,
}

const normalizeBaseURL = (value) => value.replace(/\/+$/, '')

const probeDomain = async (baseURL) => {
    const startedAt = Date.now()
    const normalized = normalizeBaseURL(baseURL)

    await axios.get(normalized, {
        timeout: PROBE_TIMEOUT_MS,
        headers: {
            'Cache-Control': 'no-cache',
        },
        // 任意 HTTP 响应都视为可达；只有超时 / 网络错误算测速失败
        validateStatus: () => true,
    })

    return {
        baseURL: normalized,
        latency: Date.now() - startedAt,
    }
}

const selectFastestFromPool = async (rule) => {
    if (rule.selected) {
        return rule.selected
    }

    if (rule.selectingPromise) {
        return rule.selectingPromise
    }

    rule.selectingPromise = (async () => {
        const results = await Promise.allSettled(rule.pool.map(probeDomain))
        const fastest = results
            .filter((result) => result && result.status === 'fulfilled')
            .map((result) => result.value)
            .sort((a, b) => a.latency - b.latency)[0]

        if (!fastest?.baseURL) {
            return ''
        }

        rule.selected = fastest.baseURL
        return rule.selected
    })().finally(() => {
        rule.selectingPromise = null
    })

    return rule.selectingPromise
}

/**
 * WebGame 开放平台 API base（不含 /open-api）。
 * 正式环境（EXPO_PUBLIC_VITE_API_PATH 为 x.msx.com）时测速选镜像；
 * 非正式或镜像均失败时回退 env 原值。
 */
export const resolveWebGameApiBaseURL = async () => {
    const envBase = normalizeBaseURL(process.env.EXPO_PUBLIC_VITE_API_PATH || '')
    if (!isProductionApiEnv()) {
        return envBase
    }

    const mirror = await selectFastestFromPool(OPEN_API_MIRROR_RULE)
    return mirror || envBase
}

/**
 * WebGame H5：正式免翻墙下将 agent.quantpic.com 换为更快镜像。
 * 非正式 / 非目标 host / 测速全失败 → 原 URL。
 */
export const rewriteAccessibleH5Url = async (url) => {
    if (!url || typeof url !== 'string') return url
    if (!isProductionApiEnv()) return url

    let parsed
    try {
        parsed = new URL(url)
    } catch {
        return url
    }

    if (parsed.hostname.toLowerCase() !== QUANTPIC_HOST) {
        return url
    }

    const baseURL = await selectFastestFromPool(QUANTPIC_MIRROR_RULE)
    if (!baseURL) {
        return url
    }

    return `${baseURL}${parsed.pathname}${parsed.search}${parsed.hash}`
}
