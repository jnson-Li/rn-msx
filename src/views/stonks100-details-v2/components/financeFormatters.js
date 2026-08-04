// 财务详情通用数值格式化工具
// 与 H5 details.jsx 内的实现保持一致，便于多端语义统一

// 数值归一化：处理 string/number/decimal，非数字返回 null
export const toNumber = (v) => {
    if (v === undefined || v === null || v === '') return null
    const n = typeof v === 'number' ? v : Number(v)
    return Number.isFinite(n) ? n : null
}

// 普通数字保留 N 位
export const fmtNum =
    (digits = 2) =>
    (v) => {
        const n = toNumber(v)
        if (n === null) return null
        return n.toFixed(digits)
    }

// 小数形式（如 0.1234）转百分比
export const fmtPercent = (v) => {
    const n = toNumber(v)
    if (n === null) return null
    return `${(n * 100).toFixed(2)}%`
}

// 已经是百分比形态（如 -2.93）的值直接拼接 %
export const fmtPercentRaw = (v) => {
    const n = toNumber(v)
    if (n === null) return null
    return `${n.toFixed(2)}%`
}

const trimZero = (s) => s.replace(/\.?0+$/, '')

/** 截断到指定小数位（不四舍五入），再补齐位数供 trimZero 使用 */
const toFixedTrunc = (n, digits = 2) => {
    const factor = 10 ** digits
    // +1e-10 避免 1.23 * 100 === 122.999... 这类浮点误差导致少截一位
    return (Math.trunc(n * factor + 1e-10) / factor).toFixed(digits)
}

const isCJKLang = (locale) => locale === 'zh' || locale === 'zh_TW'

// 本地化货币金额：中文用 万/亿/万亿+元，英文用 $+K/M/B/T
// options.perShare=true 时不缩放（用于每股值）
export const fmtLocaleMoney = (v, locale, options = {}) => {
    const { perShare = false } = options
    const n = toNumber(v)
    if (n === null) return null
    const abs = Math.abs(n)
    const sign = n < 0 ? '-' : ''

    if (isCJKLang(locale)) {
        if (perShare || abs < 1e4) return `${sign}${trimZero(abs.toFixed(2))}元`
        if (abs >= 1e12) return `${sign}${trimZero((abs / 1e12).toFixed(2))}万亿元`
        if (abs >= 1e8) return `${sign}${trimZero((abs / 1e8).toFixed(2))}亿元`
        return `${sign}${trimZero((abs / 1e4).toFixed(2))}万元`
    }
    if (perShare || abs < 1e3) return `${sign}$${trimZero(abs.toFixed(2))}`
    if (abs >= 1e12) return `${sign}$${trimZero((abs / 1e12).toFixed(2))}T`
    if (abs >= 1e9) return `${sign}$${trimZero((abs / 1e9).toFixed(2))}B`
    if (abs >= 1e6) return `${sign}$${trimZero((abs / 1e6).toFixed(2))}M`
    return `${sign}$${trimZero((abs / 1e3).toFixed(2))}K`
}

// 本地化大数字（不带货币符号，用于总股本 / 总市值在关键指标的展示）
export const fmtLocaleBigNumber = (v, locale) => {
    const n = toNumber(v)
    if (n === null) return null
    const abs = Math.abs(n)
    const sign = n < 0 ? '-' : ''

    if (isCJKLang(locale)) {
        if (abs < 1e4) return `${sign}${trimZero(toFixedTrunc(abs))}`
        if (abs >= 1e12) return `${sign}${trimZero(toFixedTrunc(abs / 1e12))}万亿`
        if (abs >= 1e8) return `${sign}${trimZero(toFixedTrunc(abs / 1e8))}亿`
        return `${sign}${trimZero(toFixedTrunc(abs / 1e4))}万`
    }
    if (abs < 1e3) return `${sign}${trimZero(toFixedTrunc(abs))}`
    if (abs >= 1e12) return `${sign}${trimZero(toFixedTrunc(abs / 1e12))}T`
    if (abs >= 1e9) return `${sign}${trimZero(toFixedTrunc(abs / 1e9))}B`
    if (abs >= 1e6) return `${sign}${trimZero(toFixedTrunc(abs / 1e6))}M`
    return `${sign}${trimZero(toFixedTrunc(abs / 1e3))}K`
}

// income_statements/balance_sheets/cash_flow_statements 后端可能返回单对象，也可能是 { items: [...] }
export const pickFirstItem = (data) => {
    if (!data) return null
    if (Array.isArray(data)) return data[0] || null
    if (Array.isArray(data?.items)) return data.items[0] || null
    return data
}
