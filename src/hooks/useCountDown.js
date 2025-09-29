import { useEffect, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'

/**
 * 倒计时 Hook
 * @param {number|string} targetTime - 目标时间戳或剩余毫秒数
 * @param {boolean} [isRemainingMs=false] - targetTime 是否为剩余毫秒数
 * @returns {object} 包含格式化后的时间对象 {days, hours, minutes, seconds}
 */
export const useCountDown = (targetTime, isRemainingMs = false) => {
    const [timeLeft, setTimeLeft] = useState(() => calculateTimeLeft(targetTime, isRemainingMs))
    const isFocused = useIsFocused()

    useEffect(() => {
        if (!isFocused) return

        const numericTime = Number(targetTime)

        // 输入验证
        if (isNaN(numericTime)) {
            console.error('Invalid targetTime:', targetTime)
            return
        }

        // 立即同步最新状态
        const initialTime = calculateTimeLeft(targetTime, isRemainingMs)
        setTimeLeft(initialTime)

        if (initialTime.total <= 0) return

        // 定时器逻辑
        const timer = setInterval(() => {
            setTimeLeft((prev) => {
                const newTotal = prev.total - 1000
                if (newTotal <= 0) {
                    clearInterval(timer)
                    return zeroTime()
                }
                return calculateFromTotal(newTotal)
            })
        }, 1000)

        return () => clearInterval(timer)
    }, [targetTime, isRemainingMs, isFocused])

    return {
        days: padZero(timeLeft.days),
        hours: padZero(timeLeft.hours),
        minutes: padZero(timeLeft.minutes),
        seconds: padZero(timeLeft.seconds),
    }
}

// ========== 工具函数 ========== //
/**
 * 数字补零（通用工具函数）
 * @param {number} num - 需要格式化的数字
 * @param {number} [length=2] - 补零后的长度
 * @returns {string} 补零后的字符串
 */
const padZero = (num, length = 2) => {
    return Math.floor(num).toString().padStart(length, '0')
}

/**
 * 计算从总毫秒数分解的时间
 * @param {number} total - 总毫秒数
 * @returns {object} 分解后的时间对象
 */
const calculateFromTotal = (total) => {
    const seconds = Math.floor((total / 1000) % 60)
    const minutes = Math.floor((total / 1000 / 60) % 60)
    const hours = Math.floor((total / (1000 * 60 * 60)) % 24)
    const days = Math.floor(total / (1000 * 60 * 60 * 24))
    return { total, days, hours, minutes, seconds }
}

/**
 * 计算剩余时间（兼容时间戳和剩余毫秒数）
 */
const calculateTimeLeft = (targetTime, isRemainingMs) => {
    const numericTime = Number(targetTime)
    if (isNaN(numericTime)) return zeroTime()

    const targetTimestamp = isRemainingMs ? Date.now() + numericTime : numericTime
    const total = Math.max(targetTimestamp - Date.now(), 0)
    return calculateFromTotal(total)
}

/**
 * 返回全零的时间对象
 */
const zeroTime = () => ({
    total: 0,
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
})
