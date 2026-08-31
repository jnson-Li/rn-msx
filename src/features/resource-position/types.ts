import type {
    PopupFrequencyType,
    ResourcePage,
    ResourceTargetUser,
    ResourceUserSubType,
} from './constants'

/**
 * 多语言字段。
 *
 * 弹窗的文案与图标都挂在 i18n_content 下（{ en: {...}, tw: {...}, zh: {...} }），
 * 规范化时会拍平成 { en: '...', tw: '...', zh: '...' }；
 * 浮窗的 day_icon / night_icon 是顶层字符串，直接以字符串形态存进来，
 * resolveLocalizedText 两种都能处理。
 */
export type LocalizedField = string | Record<string, string> | null | undefined

/**
 * 枚举字段。后端统一序列化成 { value, name }（Apifox 生成），
 * 但草稿期也出现过裸数字/字符串，unwrapEnum 一并兼容。
 */
export type RawEnumField = { value?: number | string; name?: string } | number | string | null

/** i18n_content 里单个语言块 */
export interface RawI18nBlock {
    title?: string
    content?: string
    button_name?: string
    day_icon?: string
    night_icon?: string
    [key: string]: unknown
}

/**
 * 列表接口原始条目。
 *
 * 字段名以后端 OpenAPI《MSX APP Resource Position》client 段为准，全部 snake_case：
 * - 弹窗 GET /api/v1/admin/resource-placement/client/popups
 * - 浮窗 GET /api/v1/admin/resource-placement/client/floating-windows
 * 两个接口共用大部分字段，差异项（page / display_page、i18n_content / 顶层图标）都列在这里。
 */
export interface RawResourceItem {
    id?: number | string
    name?: string
    /** 1-Web，2-App，3-Web+App */
    platform?: RawEnumField
    /** 1-全部，2-Xcard，3-非 Xcard。见 utils/resourceMatching.matchesUser 的判定边界 */
    target_user_type?: RawEnumField
    /** new / old / unverified_kyc / no_deposit，可逗号分隔，命中任意一个即算匹配 */
    user_sub_type?: string
    /** 弹窗：逗号分隔的页面，如 "home,trade" */
    page?: string
    /** 浮窗：单个页面 */
    display_page?: string
    start_time?: string
    end_time?: string
    /** 1-定时，2-立刻 */
    popup_type?: RawEnumField
    /** 1-每次进入页面均展示，2-每 N 分钟最多展示一次，3-每个用户仅展示一次 */
    freq_type?: RawEnumField
    /** 字段名叫 hours，实际下发的是分钟数，见 constants.POPUP_FREQUENCY_TYPE */
    freq_hours?: number | string
    sort?: number | string
    sort_updated_at?: string
    /** 0-否，1-是 */
    is_global_freq?: RawEnumField
    /** 1-图文模式，2-全图模式 */
    content_mode?: RawEnumField
    /** 0-关闭，1-开启 */
    is_dark_mode?: RawEnumField
    i18n_content?: Record<string, RawI18nBlock>
    web_url?: string
    app_url?: string
    /** 浮窗专用：图标在顶层而不是 i18n_content 里 */
    day_icon?: string
    night_icon?: string
    /** 0-草稿，1-已上架，2-已下架，3-定时上架 */
    status?: RawEnumField
    /** 是否要求登录后才展示。1-需要，2-不需要（文档里也出现过 0/1，见 constants） */
    is_login?: RawEnumField
    [key: string]: unknown
}

/** 列表接口 data 段：弹窗是 { list, global_config }，浮窗直接是数组 */
export interface RawGlobalConfig {
    id?: number
    /** 全局弹窗间隔，单位分钟 */
    config_value?: number | string
    /** 1-关闭，2-开启（注意与其它 0/1 开关相反） */
    status?: RawEnumField
    operate_by?: string
    operate_time?: string
}

/** 规范化后的资源位公共字段 */
export interface ResourceItem {
    id: string
    name: string
    /** 命中的页面；空数组表示后台未限定页面，视为全页面投放 */
    pages: ResourcePage[]
    sort: number
    /** 弹窗来自 i18n_content[lang].day_icon，浮窗来自顶层 day_icon */
    dayIcon: LocalizedField
    nightIcon: LocalizedField
    /** 是否启用暗黑模式独立图 */
    darkMode: boolean
    appUrl: string
    /** 展示用户：全部 / Xcard / 非 Xcard */
    targetUser: ResourceTargetUser
    /** 用户子类型，可多选；为空表示不限制。仅弹窗配置 */
    userSubTypes: ResourceUserSubType[]
    /** 上架时间（ms）；无配置为 null 表示不限制 */
    startAt: number | null
    /** 下架时间（ms）；无配置为 null 表示不限制 */
    endAt: number | null
    /** 后端显式下架标记（status 为草稿/已下架） */
    disabled: boolean
    /** 后台勾选了「需要登录」，未登录用户不展示 */
    requiresLogin: boolean
    raw: RawResourceItem
}

export interface PopupResource extends ResourceItem {
    contentMode: number
    title: LocalizedField
    content: LocalizedField
    buttonText: LocalizedField
    frequencyType: PopupFrequencyType
    /** freq_type=2 时的间隔，单位分钟（接口字段叫 freq_hours，但下发的是分钟） */
    frequencyMinutes: number
    /** 是否受全局控频约束 */
    globalFrequency: boolean
}

export type FloatingResource = ResourceItem

/** 本地展示历史，按用户分片存储 */
export interface ResourceDisplayState {
    /** popupId -> 最近一次展示时间戳(ms)，用于「每 N 分钟」频控 */
    lastShownAt: Record<string, number>
    /** popupId -> true，用于「每个用户仅展示一次」 */
    shownOnce: Record<string, true>
    /** 最近一次展示的弹窗 id，用于排序变化后的防重复 */
    lastShownPopupId: string | null
    /** 最近一次「受全局控频」弹窗的展示时间戳(ms) */
    globalLastShownAt: number
    /**
     * 当前轮次内已展示过的弹窗 id，轮空后重置，保证多个弹窗轮流展示。
     *
     * 四个 Tab 共用这一个数组（展示历史是进程内单例），所以重置必须按页面来：
     * 交易页轮空时只能清掉交易页队列里的 id，首页的进度得留着。
     * 全量清空会让首页每次进来都从 sort 最小的那个重新开始，
     * 排在后面的弹窗永远轮不到 —— 见 recordPopupShown 的 cycleMemberIds。
     */
    cycleShownIds: string[]
    /** floatingId -> true，浮窗关闭状态 */
    floatingClosed: Record<string, true>
}

/**
 * 当前用户，用于人群定向判定。
 * null 一律表示「判断不了」，上层按放行处理。
 */
export interface ResourceViewer {
    isLoggedIn: boolean
    /** 已通过 KYC；未登录时恒为 false */
    kycVerified: boolean
    /** 是否持有 Xcard；未取到时为 null（见 services/userSegmentStatus） */
    hasXcard: boolean | null
    /** 是否入过金；未取到时为 null */
    hasDeposit: boolean | null
    /** 注册时间（ms），来自 profile 的 created_at；缺失为 null */
    registeredAt: number | null
}

export interface PopupSelectionContext {
    page: ResourcePage
    now: number
    viewer: ResourceViewer
    state: ResourceDisplayState
    /** 全局控频间隔（分钟），由列表接口的 global_config 下发；0 表示未开启全局控频 */
    globalFrequencyMinutes: number
}

export type PopupRejectReason =
    | 'page'
    | 'schedule'
    | 'user'
    | 'single-frequency'
    | 'global-frequency'
    | 'already-shown-in-cycle'
    | 'invalid'

export interface PopupSelectionResult {
    popup: PopupResource | null
    /** 是否消费掉了一整轮，需要在记录展示时重置 cycleShownIds */
    resetCycle: boolean
    /** 本次参与轮转的弹窗（当前页面的队列）；重置轮次时只清这些 id */
    cycleMemberIds: string[]
    /** 被淘汰的弹窗及原因，仅用于排查 */
    rejected: { id: string; reason: PopupRejectReason }[]
}
