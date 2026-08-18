import {
    DEFAULT_GLOBAL_FREQUENCY_MINUTES,
    POPUP_CONTENT_MODE,
    POPUP_FREQUENCY_TYPE,
    POPUP_FREQUENCY_TYPE_ALIAS,
    RESOURCE_PAGE,
    RESOURCE_PAGES,
    RESOURCE_USER_SCOPE,
} from '../constants'
import type { PopupFrequencyType, ResourcePage, ResourceUserScope } from '../constants'
import type { FloatingResource, PopupResource, RawResourceItem, ResourceItem } from '../types'

const isNonEmptyString = (value: unknown): value is string =>
    typeof value === 'string' && value.trim().length > 0

const toNumber = (value: unknown, fallback: number): number => {
    if (typeof value === 'number' && Number.isFinite(value)) return value
    if (isNonEmptyString(value)) {
        const parsed = Number(value)
        if (Number.isFinite(parsed)) return parsed
    }
    return fallback
}

/**
 * 时间字段兼容毫秒/秒时间戳与字符串日期。
 * 注意 'YYYY-MM-DD HH:mm:ss' 在 iOS(Hermes) 上 Date.parse 会得到 NaN，必须先补成 ISO 形式。
 */
export const toTimestamp = (value: unknown): number | null => {
    if (value == null || value === '') return null

    if (typeof value === 'number' && Number.isFinite(value)) {
        // 10 位是秒级时间戳
        return value > 0 && value < 1e11 ? value * 1000 : value
    }

    if (!isNonEmptyString(value)) return null

    const trimmed = value.trim()
    if (/^\d+$/.test(trimmed)) return toTimestamp(Number(trimmed))

    const parsed = Date.parse(trimmed.replace(' ', 'T'))
    if (Number.isFinite(parsed)) return parsed

    const fallback = Date.parse(trimmed)
    return Number.isFinite(fallback) ? fallback : null
}

const PAGE_ALIAS: Record<string, ResourcePage> = {
    home: RESOURCE_PAGE.HOME,
    homepage: RESOURCE_PAGE.HOME,
    index: RESOURCE_PAGE.HOME,
    trade: RESOURCE_PAGE.TRADE,
    trading: RESOURCE_PAGE.TRADE,
    contract: RESOURCE_PAGE.TRADE,
    market: RESOURCE_PAGE.MARKET,
    markets: RESOURCE_PAGE.MARKET,
    quote: RESOURCE_PAGE.MARKET,
    quotes: RESOURCE_PAGE.MARKET,
    assets: RESOURCE_PAGE.ASSETS,
    asset: RESOURCE_PAGE.ASSETS,
    account: RESOURCE_PAGE.ASSETS,
    wallet: RESOURCE_PAGE.ASSETS,
}

export const normalizePage = (value: unknown): ResourcePage | null => {
    if (!isNonEmptyString(value)) return null
    return PAGE_ALIAS[value.trim().toLowerCase()] ?? null
}

/** 后端可能下发 page / displayPage / pages 三种写法，统一取出所有命中的页面 */
export const normalizePages = (item: RawResourceItem): ResourcePage[] => {
    const raw: unknown[] = []

    if (Array.isArray(item.pages)) raw.push(...item.pages)
    else if (item.pages != null) raw.push(item.pages)
    if (item.page != null) raw.push(item.page)
    if (item.displayPage != null) raw.push(item.displayPage)

    const pages = raw
        .flatMap((value) => (isNonEmptyString(value) ? value.split(',') : [value]))
        .map((value) => normalizePage(value))
        .filter((value): value is ResourcePage => value != null)

    return Array.from(new Set(pages))
}

const WEB_ONLY_TOKENS = new Set(['web', 'h5', 'pc', 'desktop'])
const APP_TOKENS = new Set(['app', 'all', 'ios', 'android', 'mobile', 'native'])

/**
 * 平台匹配。后端平台枚举尚未定稿，这里只在「明确只投 Web」时排除，
 * 未知取值一律放行 —— 接口本身已按平台过滤，客户端再猜数字枚举反而会误伤资源。
 */
export const isAppPlatform = (item: RawResourceItem): boolean => {
    const value = item.platform ?? item.terminal
    if (value == null || value === '') return true

    const tokens = (Array.isArray(value) ? value : String(value).split(','))
        .map((token) => String(token).trim().toLowerCase())
        .filter(Boolean)

    if (tokens.length === 0) return true
    if (tokens.some((token) => APP_TOKENS.has(token))) return true
    if (tokens.every((token) => WEB_ONLY_TOKENS.has(token))) return false

    return true
}

const normalizeUserScope = (item: RawResourceItem): ResourceUserScope => {
    if (item.loginRequired === true) return RESOURCE_USER_SCOPE.LOGGED_IN

    const raw = item.userScope ?? item.userType

    if (isNonEmptyString(raw)) {
        const token = raw.trim().toLowerCase()
        if (['logged_in', 'login', 'logged', 'member', 'user'].includes(token)) {
            return RESOURCE_USER_SCOPE.LOGGED_IN
        }
        if (['logged_out', 'logout', 'guest', 'visitor', 'unlogin'].includes(token)) {
            return RESOURCE_USER_SCOPE.LOGGED_OUT
        }
    }

    if (typeof raw === 'number') {
        if (raw === 1) return RESOURCE_USER_SCOPE.LOGGED_IN
        if (raw === 2) return RESOURCE_USER_SCOPE.LOGGED_OUT
    }

    return RESOURCE_USER_SCOPE.ALL
}

const normalizeFrequencyType = (value: unknown): PopupFrequencyType => {
    if (
        value === POPUP_FREQUENCY_TYPE.EVERY_ENTER ||
        value === POPUP_FREQUENCY_TYPE.EVERY_N_HOURS ||
        value === POPUP_FREQUENCY_TYPE.ONCE_PER_USER
    ) {
        return value
    }

    if (isNonEmptyString(value)) {
        const token = value.trim().toLowerCase()
        const alias = POPUP_FREQUENCY_TYPE_ALIAS[token]
        if (alias) return alias

        const numeric = Number(token)
        if (Number.isFinite(numeric)) return normalizeFrequencyType(numeric)
    }

    // 缺省按「每次进入均可展示」，由全局控频与轮转规则兜住展示密度
    return POPUP_FREQUENCY_TYPE.EVERY_ENTER
}

const firstNonEmpty = (...values: unknown[]): string => {
    for (const value of values) {
        if (isNonEmptyString(value)) return value.trim()
    }
    return ''
}

const normalizeBase = (item: RawResourceItem): ResourceItem => {
    const pages = normalizePages(item)

    return {
        id: String(item.id ?? '').trim(),
        name: firstNonEmpty(item.name),
        // page 为空表示后台未限定页面，视为全页面投放，由 matchesPage 决定
        page: pages[0] ?? null,
        sort: toNumber(item.sort, Number.MAX_SAFE_INTEGER),
        dayIcon: firstNonEmpty(item.dayIcon, item.dayImage),
        nightIcon: firstNonEmpty(item.nightIcon, item.nightImage),
        darkMode: item.darkMode !== false,
        appUrl: firstNonEmpty(item.appUrl, item.webUrl),
        userScope: normalizeUserScope(item),
        startAt: toTimestamp(item.startTime ?? item.onlineTime),
        endAt: toTimestamp(item.endTime ?? item.offlineTime),
        disabled: item.enable === false || item.status === 0 || item.status === '0',
        raw: item,
    }
}

/** 规范化后仍缺 id 的条目无法参与频控与去重，直接丢弃 */
const hasUsableId = (item: ResourceItem) => item.id.length > 0

export const normalizePopupList = (list: unknown): PopupResource[] => {
    if (!Array.isArray(list)) return []

    return list
        .filter((item): item is RawResourceItem => !!item && typeof item === 'object')
        .filter(isAppPlatform)
        .map((item) => ({
            ...normalizeBase(item),
            contentMode: toNumber(item.contentMode, POPUP_CONTENT_MODE.RICH),
            title: item.title,
            content: item.content,
            buttonText: item.buttonText,
            frequencyType: normalizeFrequencyType(item.frequencyType),
            frequencyHours: Math.max(0, toNumber(item.frequencyHours, 0)),
            // 后端未下发时默认纳入全局控频，避免多个弹窗同时轰炸用户
            globalFrequency: item.globalFrequency !== false && item.globalFrequency !== 0,
        }))
        .filter(hasUsableId)
}

export const normalizeFloatingList = (list: unknown): FloatingResource[] => {
    if (!Array.isArray(list)) return []

    return list
        .filter((item): item is RawResourceItem => !!item && typeof item === 'object')
        .filter(isAppPlatform)
        .map(normalizeBase)
        .filter(hasUsableId)
}

/** 全局控频间隔由列表接口下发，缺省用 MRD 举例的 60 分钟 */
export const resolveGlobalFrequencyMinutes = (payload: unknown): number => {
    if (!payload || typeof payload !== 'object') return DEFAULT_GLOBAL_FREQUENCY_MINUTES

    const record = payload as Record<string, unknown>
    const value =
        record.globalFrequencyMinutes ?? record.globalIntervalMinutes ?? record.globalInterval

    const minutes = toNumber(value, DEFAULT_GLOBAL_FREQUENCY_MINUTES)
    return minutes >= 0 ? minutes : DEFAULT_GLOBAL_FREQUENCY_MINUTES
}

export const RESOURCE_PAGE_LIST = RESOURCE_PAGES
