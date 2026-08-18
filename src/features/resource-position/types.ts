import type { PopupFrequencyType, ResourcePage, ResourceUserScope } from './constants'

/** 后端下发的多语言字段，形如 { en_US: 'Bonus', zh_CN: '奖励' }；也兼容直接下发字符串 */
export type LocalizedField = string | Record<string, string> | null | undefined

/** 列表接口原始条目：字段全部可选，后端未定稿部分按可选处理，规范化统一在 normalizeResource 完成 */
export interface RawResourceItem {
    id?: number | string
    name?: string
    page?: string
    displayPage?: string
    pages?: string[] | string
    platform?: string | number | string[]
    terminal?: string | number
    sort?: number | string
    status?: number | string
    enable?: boolean
    startTime?: number | string
    endTime?: number | string
    onlineTime?: number | string
    offlineTime?: number | string
    dayIcon?: string
    nightIcon?: string
    dayImage?: string
    nightImage?: string
    darkMode?: boolean
    appUrl?: string
    webUrl?: string
    userScope?: string
    userType?: string | number
    loginRequired?: boolean
    contentMode?: number | string
    title?: LocalizedField
    content?: LocalizedField
    buttonText?: LocalizedField
    frequencyType?: number | string
    frequencyHours?: number | string
    globalFrequency?: boolean | number
    globalFrequencyMinutes?: number | string
    [key: string]: unknown
}

/** 规范化后的资源位公共字段 */
export interface ResourceItem {
    id: string
    name: string
    page: ResourcePage | null
    sort: number
    dayIcon: string
    nightIcon: string
    darkMode: boolean
    appUrl: string
    userScope: ResourceUserScope
    /** 上架时间（ms）；无配置为 null 表示不限制 */
    startAt: number | null
    /** 下架时间（ms）；无配置为 null 表示不限制 */
    endAt: number | null
    /** 后端显式下架标记 */
    disabled: boolean
    raw: RawResourceItem
}

export interface PopupResource extends ResourceItem {
    contentMode: number
    title: LocalizedField
    content: LocalizedField
    buttonText: LocalizedField
    frequencyType: PopupFrequencyType
    frequencyHours: number
    /** 是否受全局控频约束 */
    globalFrequency: boolean
}

export type FloatingResource = ResourceItem

/** 本地展示历史，按用户分片存储 */
export interface ResourceDisplayState {
    /** popupId -> 最近一次展示时间戳(ms)，用于 N 小时频控 */
    lastShownAt: Record<string, number>
    /** popupId -> true，用于「每个用户仅展示一次」 */
    shownOnce: Record<string, true>
    /** 最近一次展示的弹窗 id，用于排序变化后的防重复 */
    lastShownPopupId: string | null
    /** 最近一次「受全局控频」弹窗的展示时间戳(ms) */
    globalLastShownAt: number
    /** 当前轮次内已展示过的弹窗 id，轮空后重置，保证多个弹窗轮流展示 */
    cycleShownIds: string[]
    /** floatingId -> true，浮窗关闭状态 */
    floatingClosed: Record<string, true>
}

export interface PopupSelectionContext {
    page: ResourcePage
    now: number
    isLoggedIn: boolean
    state: ResourceDisplayState
    /** 全局控频间隔（分钟），由列表接口下发，缺省用 DEFAULT_GLOBAL_FREQUENCY_MINUTES */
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
    /** 被淘汰的弹窗及原因，仅用于排查 */
    rejected: { id: string; reason: PopupRejectReason }[]
}
