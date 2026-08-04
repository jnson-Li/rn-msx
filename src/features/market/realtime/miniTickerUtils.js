/** 后端占位符：价格 / 涨跌幅推 "--" 时前端原样展示为 $-- / --% */
export const MINI_TICKER_DASH = '--'

export function isMiniTickerDashPlaceholder(value) {
    if (value == null) return false
    return String(value).trim() === MINI_TICKER_DASH
}

/** 最新价为有效数字且 > 0（不含 "--"） */
export function isValidMiniTickerClose(close) {
    if (close == null || close === '') return false
    if (isMiniTickerDashPlaceholder(close)) return false
    const value = Number(close)
    return Number.isFinite(value) && value > 0
}

/** 有可写入 store 的价格字段：有效价或 "--" 占位 */
export function hasMiniTickerCloseUpdate(close) {
    return isValidMiniTickerClose(close) || isMiniTickerDashPlaceholder(close)
}
