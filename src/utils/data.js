import dayjs from 'dayjs'

/**
 * 检查字符串是否为大于零的数值（支持百分比格式）
 * @param {string} str - 需要检查的字符串
 * @returns {boolean} 如果是大于零的数值则返回 true，否则返回 false
 */
export const isGreaterThanZero = (str) => {
    if (!str) return false
    // 去掉百分号
    let sanitizedStr = str.replace('%', '')
    // 将字符串转换为浮点数
    let num = parseFloat(sanitizedStr)
    // 检查是否为有效的数字并且是否大于零
    return !isNaN(num) && num > 0
}

/**
 * 将时间字符串转换为时间戳
 * @param {string} str - 需要转换的时间字符串
 * @param {string} format - 时间字符串的格式，例如 'YYYY-MM-DD HH:mm:ss'
 * @returns {number|undefined} 返回毫秒级时间戳，如果转换失败则返回 undefined
 */
export function getTimestamp(str, format) {
    if (str && format) {
        return dayjs(str, format).unix() * 1000
    }
}

/**
 * 将时间转换为指定格式的字符串
 * @param {string|number|Date} date - 需要格式化的时间
 * @param {string} [format='YYYY-MM-DD HH:mm'] - 输出的时间格式
 * @returns {string|null} 返回格式化后的时间字符串，如果输入无效则返回 null
 */
export function getFormatTimeStr(date, format = 'YYYY-MM-DD HH:mm') {
    return date ? dayjs(date).format(format) : null
}

/**
 * 将时间转换为 ISO 格式字符串
 * @param {string|number|Date} date - 需要格式化的时间
 * @returns {string|null} 返回 ISO 格式的时间字符串，如果输入无效则返回 null
 * @example
 * // 返回 "2024-01-01T00:00:00+08:00"
 * getFormatTime(new Date('2024-01-01'))
 */
export function getFormatTime(date) {
    return date ? dayjs(date).format() : null
}

/**
 * 根据时间戳返回相对当前时间的展示字符串
 * 规则：
 *  - 1 分钟内：X秒前
 *  - 1 分钟 ~ 1 小时：X分钟前
 *  - 1 小时 ~ 24 小时：X小时前
 *  - 超过 24 小时且在昨天：昨天 HH:mm
 *  - 昨天之前但在今年内：MM-DD HH:mm
 *  - 跨年：YYYY-MM-DD HH:mm
 * @param {string|number|Date} date - 目标时间（毫秒时间戳 / 日期）
 * @param {(key: string, options?: any) => string} t - i18n 翻译函数
 * @returns {string} 格式化后的相对时间字符串，输入无效时返回空字符串
 */
export function formatRelativeTime(date, t) {
    if (!date) return ''

    const target = dayjs(date)
    if (!target.isValid()) return ''

    const now = dayjs()

    // 1 分钟内
    const diffSeconds = now.diff(target, 'second')
    if (diffSeconds < 60) {
        return t('time_seconds_ago', { count: Math.max(diffSeconds, 0) })
    }

    // 1 分钟 ~ 1 小时
    const diffMinutes = now.diff(target, 'minute')
    if (diffMinutes < 60) {
        return t('time_minutes_ago', { count: diffMinutes })
    }

    // 1 小时 ~ 24 小时
    const diffHours = now.diff(target, 'hour')
    if (diffHours < 24) {
        return t('time_hours_ago', { count: diffHours })
    }

    // 超过 24 小时且在昨天
    if (target.isSame(now.subtract(1, 'day'), 'day')) {
        return t('time_yesterday', { time: target.format('HH:mm') })
    }

    // 昨天之前但在今年内
    if (target.isSame(now, 'year')) {
        return target.format('MM-DD HH:mm')
    }

    // 跨年
    return target.format('YYYY-MM-DD HH:mm')
}

/**
 * 根据时间戳计算并返回格式化的时间字符串
 * @param {number} timestamp - 时间戳（单位：毫秒）
 * @returns {string} 格式化后的时间字符串，例如 "45秒"、"2分钟30秒"、"1小时20分钟"、"2天5小时" 或 "3个月"
 */
export function formatDuration(timestamp) {
    if (typeof timestamp !== 'number' || timestamp < 0) {
        return '无效时间'
    }

    const totalSeconds = Math.floor(timestamp / 1000)
    const seconds = totalSeconds % 60
    const totalMinutes = Math.floor(totalSeconds / 60)
    const minutes = totalMinutes % 60
    const totalHours = Math.floor(totalMinutes / 60)
    const hours = totalHours % 24
    const totalDays = Math.floor(totalHours / 24)
    const days = totalDays % 30
    const months = Math.floor(totalDays / 30)

    if (months > 0) {
        return `${months}个月`
    } else if (totalDays > 0) {
        return `${totalDays}天`
    } else if (totalHours > 0) {
        return `${totalHours}小时`
    } else if (totalMinutes > 0) {
        return `${totalMinutes}分钟`
    } else {
        return `${seconds}秒`
    }
}

export function timeDifference(passedDate) {
    const currentDate = new Date()
    const inputDate = new Date(passedDate)

    const diffInMs = currentDate - inputDate // 计算时间差（毫秒）
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24)) // 转换为天数

    // 获取当前月的天数
    const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate()

    // 计算月数和年数
    const diffInMonths = Math.floor(diffInDays / 30) // 近似计算月数
    const diffInYears = Math.floor(diffInMonths / 12) // 计算年数
    const remainingMonths = diffInMonths % 12 // 计算剩余月数

    // 如果天数小于当前月的天数，则显示多少日
    if (diffInDays < daysInMonth) {
        return `${diffInDays}日`
    }

    // 如果大于当前月天数，且小于12个月，则显示多少月
    if (diffInMonths < 12) {
        return `${diffInMonths}个月`
    }

    // 如果超过12个月，显示多少年
    return `${diffInYears}年 ${remainingMonths}月`
}

/**
 * Converts an integer into a string of subscript digits.
 * @param {number} n - A non-negative integer.
 * @returns {string} The integer represented as subscript characters.
 */
function toSubscript(n) {
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0) {
        return String(n)
    }
    const subscriptDigits = '₀₁₂₃₄₅₆₇₈₉'
    return String(n)
        .split('')
        .map((digit) => subscriptDigits[parseInt(digit, 10)])
        .join('')
}

/**
 * Trims trailing zeros from a string of digits.
 * Handles cases like "500000" -> "5", "123000" -> "123", "107007" -> "107007", "0" -> "0".
 * @param {string} digitString - The string of digits to trim.
 * @returns {string} The trimmed string.
 */
function trimTrailingZeros(digitString) {
    // Handle edge case of input being just "0" or "00..0"
    if (/^0+$/.test(digitString)) {
        return '0'
    }
    // Remove trailing zeros, but ensure at least one digit remains.
    let trimmed = digitString
    while (trimmed.endsWith('0') && trimmed.length > 1) {
        trimmed = trimmed.substring(0, trimmed.length - 1)
    }
    return trimmed
}

/**
 * Formats a number according to specific rules:
 * - 0: "0"
 * - Negative: Handles sign, formats absolute value.
 * - >= 100000: Integer part only.
 * - 10 <= num < 100000: Truncate to 2 decimal places (e.g., 1419.65, 1419.60).
 * - 1 <= num < 10: Truncate to 4 decimal places (e.g., 7.8436, 1.2340).
 * - 0 < num < 1:
 *   - > 3 leading zeros: Subscript notation, up to 6 significant digits, trimmed (e.g., 0.0₄5).
 *   - <= 3 leading zeros: Standard notation, up to 6 significant digits, trimmed (e.g., 0.107007, 0.5).
 * @param {number} num - The number to format.
 * @returns {string} The formatted number string, or "Invalid Input".
 */
export function formatNumberCustom(numThis) {
    let num = Number(numThis)
    try {
        if (typeof num !== 'number' || isNaN(num)) {
            return '0'
        }
    } catch (error) {
        return '0'
    }

    if (num === 0) {
        return '0'
    }

    let sign = ''
    if (num < 0) {
        sign = '-'
        num = Math.abs(num)
    }

    // Case: >= 100000
    if (num >= 100000) {
        return sign + Math.floor(num).toString()
    }

    // Case: 10 <= num < 100000 (Truncate to 2 decimal places)
    if (num >= 10) {
        // Multiply, floor, then divide to truncate
        let truncatedNum = Math.floor(num * 100) / 100
        let s = truncatedNum.toString()
        let decimalPos = s.indexOf('.')

        if (decimalPos === -1) {
            // Append .00 if it became an integer after truncation
            s += '.00'
        } else {
            // Ensure exactly two decimal places by padding if needed
            let decimals = s.length - decimalPos - 1
            if (decimals === 1) {
                s += '0' // Pad if only one decimal (e.g., 1419.6 -> 1419.60)
            }
            // No need to explicitly truncate string length here because Math.floor already did
        }
        return sign + s
    }

    // Case: 1 <= num < 10 (Truncate to 4 decimal places)
    if (num >= 1) {
        // Multiply, floor, then divide to truncate
        let truncatedNum = Math.floor(num * 10000) / 10000
        let s = truncatedNum.toString()
        let decimalPos = s.indexOf('.')

        if (decimalPos === -1) {
            // Append .0000 if it became an integer
            s += '.0000'
        } else {
            // Ensure exactly four decimal places by padding if needed
            let decimals = s.length - decimalPos - 1
            s += '0'.repeat(4 - decimals) // Add missing zeros
        }
        return sign + s
    }

    // Case: 0 < num < 1 (special formatting for leading zeros)
    if (num > 0 && num < 1) {
        // Use toFixed with high precision to get digits without scientific notation
        const sLong = num.toFixed(60) // e.g., "0.0000000005810206..."
        const fracPart = sLong.substring(2) // e.g., "0000000005810206..."

        let leadingZeros = 0
        for (let i = 0; i < fracPart.length; i++) {
            if (fracPart[i] === '0') {
                leadingZeros++
            } else {
                break // Stop counting at the first non-zero digit
            }
        }

        const significantPart = fracPart.substring(leadingZeros)
        // Take up to 6 significant digits
        let significantDigits_upTo6 = significantPart.substring(0, 4)

        // Trim trailing zeros from these significant digits
        let significantDigitsTrimmed = trimTrailingZeros(significantDigits_upTo6)

        // Rule: More than 3 leading zeros -> subscript notation
        if (leadingZeros > 3) {
            // Output format: 0.0<subscript>y...y (trimmed significant digits)
            return sign + '0.0' + toSubscript(leadingZeros) + significantDigitsTrimmed
        }
        // Rule: 3 or fewer leading zeros -> standard notation
        else {
            // Construct the string with leading zeros and *trimmed* significant digits
            let result = '0.' + '0'.repeat(leadingZeros) + significantDigitsTrimmed
            return sign + result
        }
    }

    // Fallback (should not be reached by valid number inputs > 0)
    return sign + num.toString()
}

export const isOutsideUSTradingHours = () => {
    const now = new Date()

    // 1. 获取 UTC 时间
    const utcHour = now.getUTCHours()
    const utcMinute = now.getUTCMinutes()
    const utcDay = now.getUTCDay() // 0=Sunday, 6=Saturday

    // 2. 计算美东时间（ET = UTC -4 或 UTC -5，按是否夏令时）
    // 假设使用 UTC-4（夏令时），更精确的处理见下面
    const offset = -4
    let etHour = utcHour + offset
    let etDay = utcDay

    if (etHour < 0) {
        etHour += 24
        etDay = (utcDay + 6) % 7
    } else if (etHour >= 24) {
        etHour -= 24
        etDay = (utcDay + 1) % 7
    }

    // 3. 判断是否为工作日
    const isWeekday = etDay >= 1 && etDay <= 5

    // 4. 判断是否在 09:30 ~ 16:00 范围
    const inTradingHours = (etHour > 9 && etHour < 16) || (etHour === 9 && utcMinute >= 30)

    return !(isWeekday && inTradingHours)
}
