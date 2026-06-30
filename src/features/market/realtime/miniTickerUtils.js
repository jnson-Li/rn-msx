export function isValidMiniTickerClose(close) {
    if (close == null || close === '') return false
    const value = Number(close)
    return Number.isFinite(value)
}
