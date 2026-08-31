import {
    DEFAULT_GLOBAL_FREQUENCY_MINUTES,
    GLOBAL_FREQUENCY_STATUS,
    POPUP_CONTENT_MODE,
    POPUP_FREQUENCY_TYPE,
    POPUP_FREQUENCY_TYPE_ALIAS,
    RESOURCE_LOGIN_REQUIRED,
    RESOURCE_PAGE,
    RESOURCE_PAGES,
    RESOURCE_PLATFORM,
    RESOURCE_STATUS,
    RESOURCE_TARGET_USER,
    RESOURCE_USER_SUB_TYPE,
} from '../constants'
import type {
    PopupFrequencyType,
    ResourcePage,
    ResourceTargetUser,
    ResourceUserSubType,
} from '../constants'
import type {
    FloatingResource,
    LocalizedField,
    PopupResource,
    RawEnumField,
    RawGlobalConfig,
    RawI18nBlock,
    RawResourceItem,
    ResourceItem,
} from '../types'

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
 * 枚举字段解包。
 *
 * 后端所有枚举都序列化成 { value, name }，例如 freq_type: { value: 2, name: '每 N 分钟最多展示一次' }。
 * 直接拿整个对象去和数字比较永远不相等 —— 这里必须先取出 value。
 */
export const unwrapEnum = (value: RawEnumField | unknown): number | null => {
    if (value == null) return null

    if (typeof value === 'object') {
        const inner = (value as { value?: unknown }).value
        return inner == null ? null : unwrapEnum(inner as RawEnumField)
    }

    const numeric = toNumber(value, Number.NaN)
    return Number.isFinite(numeric) ? numeric : null
}

/**
 * 时间字段兼容毫秒/秒时间戳与字符串日期。
 * 客户端接口下发的是带 Z 的 UTC（2026-08-24T08:04:00Z），后台接口是 +08:00，两种都能直接 parse；
 * 'YYYY-MM-DD HH:mm:ss' 在 iOS(Hermes) 上 Date.parse 会得到 NaN，必须先补成 ISO 形式。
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

/**
 * 弹窗用 page（逗号分隔，如 "home,trade"），浮窗用 display_page（单个页面）。
 * 两个字段都要收，而且必须保留全部命中的页面 —— 只取第一个会让 "home,trade" 的弹窗在交易页消失。
 */
export const normalizePages = (item: RawResourceItem): ResourcePage[] => {
    const raw = [item.page, item.display_page]
        .filter(isNonEmptyString)
        .flatMap((value) => value.split(','))

    const pages = raw
        .map((value) => normalizePage(value))
        .filter((value): value is ResourcePage => value != null)

    return Array.from(new Set(pages))
}

/**
 * 平台匹配。platform 是 { value, name }：1-Web、2-App、3-Web+App。
 * 只在明确是「仅 Web」时排除；解析不出来一律放行，接口本身已经按 platform 过滤过。
 */
export const isAppPlatform = (item: RawResourceItem): boolean => {
    const platform = unwrapEnum(item.platform)
    if (platform == null) return true

    return platform === RESOURCE_PLATFORM.APP || platform === RESOURCE_PLATFORM.BOTH
}

/** target_user_type：1-全部，2-Xcard，3-非 Xcard。解析不出来按「全部」处理 */
const normalizeTargetUser = (item: RawResourceItem): ResourceTargetUser => {
    const value = unwrapEnum(item.target_user_type)
    if (value === RESOURCE_TARGET_USER.XCARD) return RESOURCE_TARGET_USER.XCARD
    if (value === RESOURCE_TARGET_USER.NON_XCARD) return RESOURCE_TARGET_USER.NON_XCARD
    return RESOURCE_TARGET_USER.ALL
}

const KNOWN_SUB_TYPES = new Set<string>(Object.values(RESOURCE_USER_SUB_TYPE))

/** user_sub_type：逗号分隔的多选，如 "new,unverified_kyc"。认不出的取值直接丢掉 */
const normalizeUserSubTypes = (item: RawResourceItem): ResourceUserSubType[] => {
    if (!isNonEmptyString(item.user_sub_type)) return []

    const values = item.user_sub_type
        .split(',')
        .map((value) => value.trim().toLowerCase())
        .filter((value): value is ResourceUserSubType => KNOWN_SUB_TYPES.has(value))

    return Array.from(new Set(values))
}

const normalizeFrequencyType = (value: unknown): PopupFrequencyType => {
    const numeric = unwrapEnum(value)

    if (
        numeric === POPUP_FREQUENCY_TYPE.EVERY_ENTER ||
        numeric === POPUP_FREQUENCY_TYPE.EVERY_N_MINUTES ||
        numeric === POPUP_FREQUENCY_TYPE.ONCE_PER_USER
    ) {
        return numeric
    }

    if (isNonEmptyString(value)) {
        const alias = POPUP_FREQUENCY_TYPE_ALIAS[value.trim().toLowerCase()]
        if (alias) return alias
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

/**
 * 把 i18n_content 的一个字段拍平成 { 语言: 值 }。
 *
 * 后端下发的语言比 App 支持的多（en / es / ja / ko / pt / ru / tw / zh），
 * 这里不做裁剪，交给 resolveLocalizedText 按当前语言挑，挑不到再回落英文。
 * 全部语言都为空时返回 null，方便上层用「有没有文案」判断弹窗形态。
 */
const pickI18nField = (
    i18n: Record<string, RawI18nBlock> | undefined,
    key: keyof RawI18nBlock,
): LocalizedField => {
    if (!i18n || typeof i18n !== 'object') return null

    const result: Record<string, string> = {}
    Object.keys(i18n).forEach((language) => {
        const value = i18n[language]?.[key]
        if (isNonEmptyString(value)) result[language] = value.trim()
    })

    return Object.keys(result).length > 0 ? result : null
}

const normalizeBase = (item: RawResourceItem): ResourceItem => {
    const i18n = item.i18n_content
    const status = unwrapEnum(item.status)

    return {
        id: String(item.id ?? '').trim(),
        name: firstNonEmpty(item.name),
        pages: normalizePages(item),
        sort: toNumber(item.sort, Number.MAX_SAFE_INTEGER),
        // 弹窗图标按语言分开配置，浮窗是顶层单图；两种形态都塞进 LocalizedField
        dayIcon: pickI18nField(i18n, 'day_icon') ?? firstNonEmpty(item.day_icon),
        nightIcon: pickI18nField(i18n, 'night_icon') ?? firstNonEmpty(item.night_icon),
        darkMode: unwrapEnum(item.is_dark_mode) === 1,
        // app_url 缺省时退回 web_url：两者多数配置里就是同一个地址
        appUrl: firstNonEmpty(item.app_url, item.web_url),
        targetUser: normalizeTargetUser(item),
        userSubTypes: normalizeUserSubTypes(item),
        startAt: toTimestamp(item.start_time),
        endAt: toTimestamp(item.end_time),
        disabled: status === RESOURCE_STATUS.DRAFT || status === RESOURCE_STATUS.OFFLINE,
        requiresLogin: unwrapEnum(item.is_login) === RESOURCE_LOGIN_REQUIRED,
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
        .map((item) => {
            const i18n = item.i18n_content

            return {
                ...normalizeBase(item),
                contentMode: unwrapEnum(item.content_mode) ?? POPUP_CONTENT_MODE.RICH,
                title: pickI18nField(i18n, 'title'),
                content: pickI18nField(i18n, 'content'),
                buttonText: pickI18nField(i18n, 'button_name'),
                frequencyType: normalizeFrequencyType(item.freq_type),
                frequencyMinutes: Math.max(0, toNumber(item.freq_hours, 0)),
                globalFrequency: unwrapEnum(item.is_global_freq) === 1,
            }
        })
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

/**
 * 全局控频间隔，随弹窗列表下发在 data.global_config。
 *
 * status 的取值和别的开关是反的：1-关闭，2-开启。关闭时返回 0，
 * passesGlobalFrequency 会把 0 当作「不做全局拦截」。
 */
export const resolveGlobalFrequencyMinutes = (payload: unknown): number => {
    if (!payload || typeof payload !== 'object') return DEFAULT_GLOBAL_FREQUENCY_MINUTES

    const config = (payload as { global_config?: RawGlobalConfig }).global_config
    if (!config || typeof config !== 'object') return DEFAULT_GLOBAL_FREQUENCY_MINUTES

    if (unwrapEnum(config.status) === GLOBAL_FREQUENCY_STATUS.OFF) return 0

    const minutes = toNumber(config.config_value, DEFAULT_GLOBAL_FREQUENCY_MINUTES)
    return minutes >= 0 ? minutes : DEFAULT_GLOBAL_FREQUENCY_MINUTES
}

export const RESOURCE_PAGE_LIST = RESOURCE_PAGES
