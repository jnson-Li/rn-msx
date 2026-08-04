import BigNumber from 'bignumber.js'
// 结构请求参数
export const objToUrl = (obj) => {
    const tempArray = []
    for (const item in obj) {
        if (item) {
            tempArray.push(`${item}=${obj[item]}`)
        }
    }
    if (tempArray.length === 0) return ''
    return `?${tempArray.join('&')}`
}
// 缩短address
export function addressAbbreviation(address, num = 5) {
    if (!address) return ''
    return `${address.slice(0, num)}...${address.slice(address.length - num, address.length)}`
}
// 缩短address
export function addressAbbreviationOther(address, num1 = 6, num2 = 4) {
    if (!address) return ''
    return `${address.slice(0, num1)}...${address.slice(address.length - num2, address.length)}`
}
// 格式化数字
export function formatNumber(number, precision = 6) {
    if (!number) return 0
    const bn = new BigNumber(number)
    if (number > 1000) {
        if (bn.isGreaterThanOrEqualTo(1e12)) {
            return (
                bn
                    .dividedBy(1e12)
                    .toFixed(2)
                    .replace(/\.?0+$/, '') + 'T'
            )
        } else if (bn.isGreaterThanOrEqualTo(1e9)) {
            return (
                bn
                    .dividedBy(1e9)
                    .toFixed(2)
                    .replace(/\.?0+$/, '') + 'B'
            )
        } else if (bn.isGreaterThanOrEqualTo(1e6)) {
            return (
                bn
                    .dividedBy(1e6)
                    .toFixed(2)
                    .replace(/\.?0+$/, '') + 'M'
            )
        } else if (bn.isGreaterThanOrEqualTo(1e3)) {
            return (
                bn
                    .dividedBy(1e3)
                    .toFixed(2)
                    .replace(/\.?0+$/, '') + 'K'
            )
        } else {
            return bn.toFixed(2).replace(/\.?0+$/, '')
        }
    } else {
        return new BigNumber(number).toFormat(precision).replace(/\.?0+$/, '')
    }
}

// 处理一个数乘以10的负n次方
export const delWithNumber = (amount, dec) => {
    // 创建 BigNumber 实例
    const num = new BigNumber(amount)
    // 计算 乘以 10 的负 n 次方
    const result = num.multipliedBy(new BigNumber(10).pow(-dec))
}

export const delNumber = (amount, dec) =>
    new BigNumber(amount).multipliedBy(new BigNumber(10).pow(-dec))

// 计算总和
export const totalValue = (data) => data.reduce((sum, item) => sum + parseFloat(item.value), 0)

// 手动实现防抖函数
export const debounce = (func, delay) => {
    let timer
    return (...args) => {
        clearTimeout(timer)
        timer = setTimeout(() => {
            func(...args)
        }, delay)
    }
}

/**
 * 根据传入的字符串判断是否带有百分号，并返回对应的正负值
 * @param {string} input - 输入的字符串，可能带有百分号
 * @returns {number} - 返回解析后的正负值
 */
export const parsePercentage = (input) => {
    if (!input) return 0 // 如果输入为空，返回 0
    const isPercentage = input.includes('%') // 判断是否包含百分号
    const value = parseFloat(input.replace('%', '')) // 去掉百分号并转换为数字
    return isPercentage ? value / 100 : value // 如果是百分号，除以 100，否则直接返回
}

/**
 * 获取当前URL的路径和查询参数'code'的值。
 * @returns {object} 包含路径(path)和code码(code)的对象。
 *                   如果URL中没有'code'参数，则code为null。
 */
export const getUrlPathAndCode = () => {
    // 获取当前URL的路径部分 (例如: "/users/profile")
    const path = window.location.pathname

    // 获取当前URL的查询字符串部分 (例如: "?code=12345&state=abc")
    const queryString = window.location.search

    // 使用URLSearchParams解析查询字符串
    const urlParams = new URLSearchParams(queryString)

    // 获取'code'参数的值
    // 如果'code'参数不存在，params.get()会返回null
    const code = urlParams.get('code')

    return {
        path: path,
        code: code,
    }
}
/**
 * 获取当前页面的URL查询参数值
 * @param {string} paramName - 要查询的参数名
 * @returns {string|null} - 参数值（不存在返回null，空值返回空字符串）
 */
export const getQueryParam = (paramName) => {
    // 1. 参数校验
    if (typeof paramName !== 'string' || paramName.trim() === '') {
        console.warn('[getQueryParam] 参数名必须是有效字符串')
        return null
    }

    // 2. 非浏览器环境安全降级
    if (typeof window === 'undefined' || !window.location) {
        console.warn('[getQueryParam] 非浏览器环境无法获取URL参数')
        return null
    }

    // 3. 直接解析当前URL的查询参数
    try {
        const params = new URLSearchParams(window.location.search)
        // 明确区分：参数不存在（null） vs 参数值为空（""）
        return params.has(paramName) ? params.get(paramName) : null
    } catch (e) {
        console.warn('[getQueryParam] 参数解析失败', e)
        return null
    }
}
/**
 * 检查给定值是否为一个"严格"的空对象
 * @param {*} item 要检查的值
 * @returns {boolean} 如果是空对象则返回 true，否则返回 false
 */
export const isEmptyObject = (item) => {
    // 1. 必须是对象类型 (排除 null, undefined, number, string, boolean, symbol, bigint)
    // 2. 不能是 null
    // 3. 自身没有可枚举属性 (Object.keys 返回自身可枚举属性的键名数组)
    // 4. (可选，更严格) 确保它直接由 Object 构造，而不是数组、Date 等其他对象
    return (
        typeof item === 'object' &&
        item !== null &&
        Object.keys(item).length === 0 &&
        item.constructor === Object
    ) // 如果你只想要纯粹的 {}, 加上这句
    // 如果像 [] 这样的空数组也算"通过"检查（但不推荐），可以去掉 item.constructor === Object
}

/**
 * Converts input to a number if possible, then formats it to a fixed number of decimal places.
 * Returns the formatted number, or 0 if the input cannot be converted to a finite number.
 *
 * @param {any} num - The value to format (can be number, string, etc.).
 * @param {number} decimals - The number of digits to appear after the decimal point. Must be a non-negative integer.
 * @returns {number} The formatted number, or 0 if conversion fails or result is non-finite.
 */
export const format = (num, decimals) => {
    // 1. Ensure decimals is a valid non-negative integer, default to 0 otherwise
    const validDecimals =
        typeof decimals === 'number' && Number.isInteger(decimals) && decimals >= 0 ? decimals : 0

    // 2. Attempt to convert the input `num` to a number
    let numericValue = Number(num)

    // 3. Check if the conversion resulted in a finite number
    //    Number.isFinite() correctly handles NaN, Infinity, and -Infinity
    if (Number.isFinite(numericValue)) {
        // 4. Format the number to the specified decimal places (returns a string)
        let formattedString = numericValue.toFixed(validDecimals)
        // 5. Convert the formatted string back to a number using parseFloat
        //    This removes potential trailing zeros if desired, though toFixed handles the precision.
        //    Crucially, it returns a number type as expected by the Progress component.
        return parseFloat(formattedString)
    } else {
        // 6. If input wasn't a finite number (e.g., "abc", undefined, null converted to 0 but we check original)
        //    Return 0 as a fallback. Note: Number(null) is 0, which is finite, so null input will result in 0.00 (if decimals=2).
        //    If the goal was to return 0 *only* if the original input wasn't numeric-like, the check would need to be more complex,
        //    but for this use case (accepting numeric strings), this approach is common.
        return 0
    }
}

export const checkImage = (url) => {
    return new Promise((resolve) => {
        const img = new Image()
        img.onload = () => resolve(true)
        img.onerror = () => resolve(false)
        img.src = url
    })
}

export const formatTimestamp = (timestamp, format = 'YYYY-MM-DD HH:mm:ss') => {
    const date = new Date(timestamp)
    const pad = (num) => num.toString().padStart(2, '0')

    const replacements = {
        YYYY: date.getFullYear(),
        MM: pad(date.getMonth() + 1),
        DD: pad(date.getDate()),
        HH: pad(date.getHours()),
        mm: pad(date.getMinutes()),
        ss: pad(date.getSeconds()),
    }

    return format.replace(/YYYY|MM|DD|HH|mm|ss/g, (match) => replacements[match])
}

/**
 * 限制输入为正浮点数（最多保留两位小数）
 * @param text 用户输入的原始字符串
 * @param decimalPlaces 小数位数，默认2位
 * @returns 合法字符串
 */
export const formatDecimalInput = (text, decimalPlaces = 2) => {
    if (decimalPlaces < 0) decimalPlaces = 0
    let cleaned = String(text).replace(/[^0-9.]/g, '')
    const parts = cleaned.split('.')
    if (parts.length > 2) {
        cleaned = parts[0] + '.' + parts.slice(1).join('')
    }
    // 如果是以"."开头，补0变成"0."
    if (cleaned.startsWith('.')) {
        cleaned = '0' + cleaned
    }
    // 去除前导0（保留 "0" 和 "0.xxx"）
    cleaned = cleaned.replace(/^0+(\d)/, '$1')

    const decimalRegex = new RegExp(`^(\\d*\\.?\\d{0,${decimalPlaces}}).*`)
    cleaned = cleaned.replace(decimalRegex, '$1')
    return cleaned
}

/**
 * 小数位已满时锁住 TextInput maxLength，从原生层拦截多余按键，避免先显示再截断的闪烁。
 * 未满精度时不限制，以便继续输入整数位或小数位。
 */
export const getDecimalInputMaxLength = (value, decimalPlaces = 2) => {
    if (decimalPlaces < 0) return undefined
    const str = String(value ?? '')
    if (!str.includes('.')) return undefined
    const frac = str.split('.')[1] ?? ''
    if (frac.length < decimalPlaces) return undefined
    return str.length
}

export const truncateDecimals = (value, decimals) => {
    if (!value) return '0'

    const strValue = String(value)
    if (!strValue.includes('.')) return strValue
    const [integerPart, decimalPart] = strValue.split('.')
    if (decimalPart.length <= decimals) return strValue

    return `${integerPart}.${decimalPart.substring(0, decimals)}`
}
export const truncateDecimals5 = (value, decimals) => {
    if (value === null || value === undefined || value === '') return '--'

    const strValue = String(value).trim()
    if (!strValue || strValue === '--') return '--'

    const numericValue = Number(strValue)
    if (!Number.isFinite(numericValue)) return '--'

    const sign = strValue.startsWith('-') ? '-' : ''
    const absValue = strValue.replace(/^-/, '')
    const [integerPart, decimalPart = ''] = absValue.split('.')
    const safeDecimals = Number.isInteger(decimals) && decimals >= 0 ? decimals : 0
    const truncatedDecimal = decimalPart.substring(0, safeDecimals).padEnd(safeDecimals, '0')

    if (safeDecimals <= 0) return `${sign}${integerPart || '0'}`
    return `${sign}${integerPart || '0'}.${truncatedDecimal}`
}

export const truncateDecimals3 = (value, decimals = 2) => {
    // 如果值为空或无效，返回 '0'
    if (!value || value === '') return '0'

    try {
        // 使用 BigNumber 处理数值，确保精度
        const bn = new BigNumber(value)

        // 如果 BigNumber 无效，返回 '0'
        if (!bn.isFinite()) return '0'

        // 使用 BigNumber 的 decimalPlaces 方法截断小数位
        return bn.decimalPlaces(decimals, BigNumber.ROUND_DOWN).toString()
    } catch (error) {
        // 如果转换失败，返回 '0'
        console.warn('truncateDecimals error:', error)
        return '0'
    }
}

/**
 * 用 BigNumber 计算：num1 的绝对值 - num2 的绝对值（保留顺序）
 * @param {string} num1
 * @param {string} num2
 * @returns {string} 运算结果字符串
 */
export const subtractAbsInOrder = (num1, num2) => {
    const abs1 = new BigNumber(num1).abs()
    const abs2 = new BigNumber(num2).abs()

    const result = abs1.minus(abs2)
    return result.toString()
}

export const truncateDecimalTrimZero = (
    number,
    decimalPlaces = 6,
    useThousandSeparator = false,
) => {
    const bn = new BigNumber(number)
    if (!bn.isFinite()) return ''

    // 截断到指定位数（向零截断）
    const truncated = bn.decimalPlaces(decimalPlaces, BigNumber.ROUND_DOWN)

    // 用明确的小数位格式化，避免受全局 DECIMAL_PLACES 影响 & 避免科学计数法
    let s = truncated.toFixed(decimalPlaces)

    // 去掉尾随 0 和多余的小数点
    s = s
        .replace(/(\.\d*?[1-9])0+$/, '$1')
        .replace(/\.0+$/, '')
        .replace(/\.$/, '')

    // 如果需要千分位格式化
    if (useThousandSeparator) {
        // 分离整数部分和小数部分
        const parts = s.split('.')
        // 给整数部分添加千分位
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',')
        // 重新组合
        s = parts.join('.')
    }

    return s
}

/**
 * 格式化数字：最多保留指定位小数，去掉末尾无意义的 0（不强制补零）
 * @param {any} value - 数值或可解析的字符串（可带尾部 %）
 * @param {number} maxDecimals - 最多保留的小数位数，默认 2
 * @param {string} fallback - 无效值时的占位符，默认 ''
 * @returns {string}
 */
export const formatDecimalTrim = (value, maxDecimals = 2, fallback = '') => {
    if (value === null || value === undefined || value === '') return fallback

    const str = String(value).trim().replace(/%$/, '')
    if (str === '') return fallback

    const formatted = truncateDecimalTrimZero(str, maxDecimals)
    return formatted === '' ? fallback : formatted
}

// 邮箱脱敏函数
export const obfuscateEmail = (email) => {
    // 安全判断：如果email为空或不是字符串，返回默认值
    if (!email || typeof email !== 'string') {
        return '****@****.***'
    }

    // 检查邮箱格式是否有效
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
        return '****@****.***'
    }

    // 分割本地部分和域名部分
    const [localPart, domain] = email.split('@')

    // 处理本地部分：前三位 + *** + 后三位
    if (localPart.length <= 3) {
        // 如果本地部分长度 <= 3，只显示原内容 + ***
        return `${localPart}***@${domain}`
    } else if (localPart.length <= 6) {
        // 如果本地部分长度在 4-6 之间，只显示前两位 + *** + 后一位
        // 因为总长度不够，无法展示前三位后三位
        return `${localPart.substring(0, 2)}***${localPart.substring(localPart.length - 1)}@${domain}`
    } else {
        // 正常情况：前三位 + *** + 后三位
        return `${localPart.substring(0, 3)}***${localPart.substring(localPart.length - 3)}@${domain}`
    }
}

// 邮箱脱敏函数（短版）：本地部分显示「前2位 + ** + 末位」，
// 域名显示「首位 + ** + 末位」，中间统一用固定两个 * 代替。
// 例如：rocky123@gmail.com → ro**3@g**m
export const obfuscateEmailShort = (email) => {
    // 安全判断：如果email为空或不是字符串，返回默认值
    if (!email || typeof email !== 'string') {
        return '**@**'
    }

    // 检查邮箱格式是否有效
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
        return '**@**'
    }

    // 分割本地部分和域名部分
    const [localPart, domain] = email.split('@')

    // 本地部分：前2位 + ** + 末位（长度不足时直接补 **）
    const maskedLocal =
        localPart.length <= 2
            ? `${localPart}**`
            : `${localPart.slice(0, 2)}**${localPart.slice(-1)}`

    // 域名部分：首位 + ** + 末位
    const maskedDomain =
        domain.length <= 1 ? `${domain}**` : `${domain.slice(0, 1)}**${domain.slice(-1)}`

    return `${maskedLocal}@${maskedDomain}`
}

export const truncateDecimals2 = (value, decimals) => {
    if (value === null || value === undefined || value === '') return '0'

    const bn = new BigNumber(value)
    if (!bn.isFinite() || bn.isZero()) return '0'

    return bn.decimalPlaces(decimals, BigNumber.ROUND_DOWN).toFixed(decimals)
}

export const formatNumberWithCommasFixed2 = (
    value,
    fallback = '--',
    decimals,
    trimTrailingZeros = false,
) => {
    if (value === null || value === undefined || value === '') return fallback

    const numericValue = Number(value)
    if (!Number.isFinite(numericValue)) return fallback

    const shouldTruncate =
        typeof decimals === 'number' && Number.isInteger(decimals) && decimals >= 0

    const formattedValue = shouldTruncate ? truncateDecimals2(value, decimals) : String(value)
    const [intPart, rawDecimalPart] = formattedValue.split('.')
    const intWithComma = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')

    if (!trimTrailingZeros) {
        if (rawDecimalPart === undefined) return `${intWithComma}.00`
        if (rawDecimalPart.length === 0) return `${intWithComma}.00`
        if (rawDecimalPart.length === 1) return `${intWithComma}.${rawDecimalPart}0`
        return `${intWithComma}.${rawDecimalPart}`
    }

    if (rawDecimalPart === undefined) return intWithComma

    const decimalPart = rawDecimalPart.replace(/0+$/, '')
    if (!decimalPart) return intWithComma

    return `${intWithComma}.${decimalPart}`
}

export const formatNumberMany = (num) => {
    if (!num || Number(num) <= 0) {
        return '0.00'
    }
    let str = String(num)

    if (str.includes('.')) {
        const [intPart, decimalPart] = str.split('.')
        str = intPart + '.' + decimalPart.slice(0, 2)
    }
    const [intPart, decimalPart] = str.split('.')

    const intWithComma = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')

    return decimalPart !== undefined ? `${intWithComma}.${decimalPart}` : intWithComma
}

/**
 * 10分钟倒计时函数
 * @param {Function} callback - 每秒更新时调用的回调函数，接收剩余秒数
 * @param {Function} onComplete - 倒计时结束时调用的回调函数
 * @returns {Object} 包含start、pause、resume、stop方法的对象
 */
export const countdownTimer = (callback, onComplete) => {
    let remainingTime = 10 * 60 // 10分钟 = 600秒
    let timerId = null
    let isPaused = false

    const timer = {
        // 开始倒计时
        start() {
            if (timerId !== null) return // 已经在运行

            const startTime = Date.now()

            timerId = setInterval(() => {
                const elapsed = Math.floor((Date.now() - startTime) / 1000)
                remainingTime = Math.max(0, 10 * 60 - elapsed)

                // 调用回调函数，传入剩余秒数
                if (callback) {
                    callback(remainingTime)
                }

                // 倒计时完成
                if (remainingTime === 0) {
                    clearInterval(timerId)
                    timerId = null
                    if (onComplete) {
                        onComplete()
                    }
                }
            }, 1000)
        },

        // 暂停倒计时
        pause() {
            if (timerId !== null) {
                clearInterval(timerId)
                timerId = null
                isPaused = true
            }
        },

        // 继续倒计时
        resume() {
            if (isPaused) {
                isPaused = false
                this.start()
            }
        },

        // 停止并重置
        stop() {
            if (timerId !== null) {
                clearInterval(timerId)
                timerId = null
            }
            remainingTime = 10 * 60
            isPaused = false
        },

        // 获取剩余时间（秒）
        getRemaining() {
            return remainingTime
        },

        // 获取格式化的时间 (MM:SS)
        getFormattedTime() {
            const minutes = Math.floor(remainingTime / 60)
            const seconds = remainingTime % 60
            return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
        },
    }

    return timer
}

export const canClick = (delay = 2000) => {
    let lastTime = 0
    return () => {
        const now = Date.now()
        if (now - lastTime < delay) return false
        lastTime = now
        return true
    }
}
