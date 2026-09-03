/**
 * 站内资源位（弹窗 / Tab 页右下角浮窗）常量。
 *
 * 语义来源：《MSX 站内资源位管理 MRD》+ 后端《MSX APP Resource Position - Logic & API Specification》。
 * 两份文档对「频控由谁判断」的结论不一致：MRD 把频控算法写在 App 侧并列为待确认项，
 * 后端文档则声明由后端处理。这里按 MRD 实现完整的客户端频控，
 * 后端若也做了拦截，客户端这层只会更保守，不会放出更多弹窗，因此两种结论都能兼容。
 */

export const RESOURCE_PAGE = {
    HOME: 'home',
    TRADE: 'trade',
    MARKET: 'market',
    ASSETS: 'assets',
} as const

export type ResourcePage = (typeof RESOURCE_PAGE)[keyof typeof RESOURCE_PAGE]

export const RESOURCE_PAGES: ResourcePage[] = [
    RESOURCE_PAGE.HOME,
    RESOURCE_PAGE.TRADE,
    RESOURCE_PAGE.MARKET,
    RESOURCE_PAGE.ASSETS,
]

/**
 * 底部 Tab 路由名 → 资源位 page 枚举。
 * 路由名与 navigation/bottom-tabs.js 的 routename 一一对应：
 * HomePage=MSX 首页、MarketPage=行情、ContractPage=交易、AccontPage=资产。
 * Wallet（钱包）不在 MRD 的四个页面内，故不参与资源位匹配。
 */
export const ROUTE_TO_RESOURCE_PAGE: Record<string, ResourcePage> = {
    HomePage: RESOURCE_PAGE.HOME,
    MarketPage: RESOURCE_PAGE.MARKET,
    ContractPage: RESOURCE_PAGE.TRADE,
    AccontPage: RESOURCE_PAGE.ASSETS,
}

/** 投放端。接口按 platform=2 过滤，客户端再挡一次 Web-only 的脏数据。 */
export const RESOURCE_PLATFORM = {
    WEB: 1,
    APP: 2,
    BOTH: 3,
} as const

/**
 * 资源状态。客户端接口正常只会下发「已上架」，
 * 但草稿/已下架一旦漏出来必须挡掉；「定时上架」交给 start_time/end_time 判断。
 */
export const RESOURCE_STATUS = {
    DRAFT: 0,
    LIVE: 1,
    OFFLINE: 2,
    SCHEDULED: 3,
} as const

/** 全局控频开关。注意与其它 0/1 开关相反：1 是关闭，2 才是开启。 */
export const GLOBAL_FREQUENCY_STATUS = {
    OFF: 1,
    ON: 2,
} as const

/**
 * is_login：是否要求登录后才展示。1-需要，2-不需要。
 *
 * 接口文档里这个字段有三种自相矛盾的写法：
 * - schema 写 integer「1-需要，2-不需要」
 * - client 响应示例里是 { value: 1, name: "需要登录" }（对象形态）
 * - options 接口示例里却是 [{value:0,name:"不登录"},{value:1,name:"登录"}]（0/1）
 *
 * 三种写法唯一一致的是「1 = 需要登录」，所以判定只认 1，
 * 其余取值（0 / 2 / 缺失 / 解析失败）一律当作不要求登录 ——
 * 宁可少拦一个，也不要因为取值口径变了就把所有弹窗都挡在登录后面。
 */
export const RESOURCE_LOGIN_REQUIRED = 1

/**
 * 单弹窗频控类型。
 *
 * 注意 type 2 的单位是「分钟」不是「小时」——接口字段名叫 freq_hours，
 * 但线上下发的枚举名写得很清楚：{ value: 2, name: '每 N 分钟最多展示一次' }。
 * 早期 MRD 写的是小时，按小时解析会把「2 分钟」放大成 2 小时（60 倍），
 * 配合「冷却中的弹窗挡住整条队列」会让整页弹窗静默好几个小时。
 */
export const POPUP_FREQUENCY_TYPE = {
    /** 每次进入页面均可展示 */
    EVERY_ENTER: 1,
    /** 每 N 分钟最多展示 1 次，N 取 frequencyMinutes（对应接口的 freq_hours） */
    EVERY_N_MINUTES: 2,
    /** 每个用户仅展示 1 次 */
    ONCE_PER_USER: 3,
} as const

export type PopupFrequencyType = (typeof POPUP_FREQUENCY_TYPE)[keyof typeof POPUP_FREQUENCY_TYPE]

/** 后端下发字符串枚举时的兼容映射 */
export const POPUP_FREQUENCY_TYPE_ALIAS: Record<string, PopupFrequencyType> = {
    every: POPUP_FREQUENCY_TYPE.EVERY_ENTER,
    every_enter: POPUP_FREQUENCY_TYPE.EVERY_ENTER,
    always: POPUP_FREQUENCY_TYPE.EVERY_ENTER,
    minutes: POPUP_FREQUENCY_TYPE.EVERY_N_MINUTES,
    every_n_minutes: POPUP_FREQUENCY_TYPE.EVERY_N_MINUTES,
    // 早期草稿用过的字符串形态，留着兜底
    hours: POPUP_FREQUENCY_TYPE.EVERY_N_MINUTES,
    every_n_hours: POPUP_FREQUENCY_TYPE.EVERY_N_MINUTES,
    daily: POPUP_FREQUENCY_TYPE.EVERY_N_MINUTES,
    once: POPUP_FREQUENCY_TYPE.ONCE_PER_USER,
    once_per_user: POPUP_FREQUENCY_TYPE.ONCE_PER_USER,
}

/** 弹窗内容形态。1=图文（后端示例值），2=纯图片。后端未定稿，做兼容取值。 */
export const POPUP_CONTENT_MODE = {
    RICH: 1,
    IMAGE: 2,
} as const

/** target_user_type：展示用户。1-全部，2-Xcard 用户，3-非 Xcard 用户。 */
export const RESOURCE_TARGET_USER = {
    ALL: 1,
    XCARD: 2,
    NON_XCARD: 3,
} as const

export type ResourceTargetUser = (typeof RESOURCE_TARGET_USER)[keyof typeof RESOURCE_TARGET_USER]

/**
 * user_sub_type：用户子类型，仅弹窗有，可逗号分隔多选。
 * 后端确认的取值就是这四个（历史文档里的 new_user / kyc_pass 已废弃）。
 */
export const RESOURCE_USER_SUB_TYPE = {
    NEW: 'new',
    OLD: 'old',
    UNVERIFIED_KYC: 'unverified_kyc',
    NO_DEPOSIT: 'no_deposit',
} as const

export type ResourceUserSubType =
    (typeof RESOURCE_USER_SUB_TYPE)[keyof typeof RESOURCE_USER_SUB_TYPE]

/**
 * 「新用户」口径：注册多少天以内算新用户。
 *
 * 后端与 PM 都没给过这个数，这里先按 30 天。改口径只要改这一个常量，
 * 但它是业务规则，正式上线前需要产品确认 —— 放在 App 里意味着改口径要发版。
 */
export const NEW_USER_WINDOW_DAYS = 30

/**
 * 全局控频默认间隔（分钟）。
 * MRD 举例 60 分钟，但该值应由后端随列表下发；下发缺失时用这个兜底。
 */
export const DEFAULT_GLOBAL_FREQUENCY_MINUTES = 60

/** 展示历史本地存储 key，按用户维度分片，见 services/resourceDisplayStore.ts */
export const RESOURCE_DISPLAY_STORAGE_KEY = 'resource_position_display_v1'

/** ModalStack 里弹窗的固定 id，保证同一时刻只有一个资源位弹窗 */
export const RESOURCE_POPUP_MODAL_ID = 'resource-position-popup'

/** 资源位弹窗在 ModalStack 中的优先级：低于强制升级弹窗等系统级弹窗 */
export const RESOURCE_POPUP_MODAL_PRIORITY = -10
