import { useContext, useEffect, useState } from 'react'
import { NavigationContext } from '@react-navigation/native'
import { getServerNow, subscribeServerClock } from '@/features/server-clock'

/**
 * 倒计时 Hook
 * 无 Navigation 上下文时（如 Modal / 弹窗）视为始终 focused，避免 useIsFocused 抛错
 * 剩余时间基于校准后的服务端时间（getServerNow），与 Web 对齐
 * @param {number|string} targetTime - 目标时间戳或剩余毫秒数
 * @param {boolean} [isRemainingMs=false] - targetTime 是否为剩余毫秒数
 * @returns {object} 包含格式化后的时间对象 {days, hours, minutes, seconds}
 */
export const useCountDown = (targetTime, isRemainingMs = false) => {
    const navigation = useContext(NavigationContext)
    const [isFocused, setIsFocused] = useState(() => (navigation ? navigation.isFocused() : true))
    const [timeLeft, setTimeLeft] = useState(() =>
        calculateTimeLeft(targetTime, isRemainingMs, resolveEndAt(targetTime, isRemainingMs)),
    )

    useEffect(() => {
        if (!navigation) {
            setIsFocused(true)
            return undefined
        }

        setIsFocused(navigation.isFocused())
        const unsubscribeFocus = navigation.addListener('focus', () => setIsFocused(true))
        const unsubscribeBlur = navigation.addListener('blur', () => setIsFocused(false))

        return () => {
            unsubscribeFocus()
            unsubscribeBlur()
        }
    }, [navigation])

    useEffect(() => {
        if (!isFocused) return

        const numericTime = Number(targetTime)

        // 输入验证
        if (isNaN(numericTime)) {
            console.error('Invalid targetTime:', targetTime)
            return
        }

        // 绝对截止时间：开盘用 open_time；剩余毫秒模式在 effect 启动时锚定一次
        const endAt = resolveEndAt(targetTime, isRemainingMs)
        let timer = null

        const clearTimer = () => {
            if (timer) {
                clearInterval(timer)
                timer = null
            }
        }

        const ensureTimer = (total) => {
            if (total <= 0) {
                clearTimer()
                return
            }
            if (timer) return
            timer = setInterval(() => {
                const nextTotal = tick()
                if (nextTotal <= 0) clearTimer()
            }, 1000)
        }

        const tick = () => {
            const next = calculateTimeLeft(targetTime, isRemainingMs, endAt)
            setTimeLeft(next)
            ensureTimer(next.total)
            return next.total
        }

        tick()

        // 回前台校时成功后立即按新 offset 重算（含：校时前误显示 00:00:00 的纠正）
        const unsubscribeClock = subscribeServerClock(() => {
            tick()
        })

        return () => {
            clearTimer()
            unsubscribeClock()
        }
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

const resolveEndAt = (targetTime, isRemainingMs) => {
    const numericTime = Number(targetTime)
    if (isNaN(numericTime)) return 0
    return isRemainingMs ? getServerNow() + numericTime : numericTime
}

/**
 * 计算剩余时间（兼容时间戳和剩余毫秒数）
 * @param {number|string} targetTime
 * @param {boolean} isRemainingMs
 * @param {number} [endAt] 已锚定的截止时间；不传则现场解析
 */
const calculateTimeLeft = (targetTime, isRemainingMs, endAt) => {
    const numericTime = Number(targetTime)
    if (isNaN(numericTime)) return zeroTime()

    const targetTimestamp =
        endAt != null && Number.isFinite(endAt) ? endAt : resolveEndAt(targetTime, isRemainingMs)
    const total = Math.max(targetTimestamp - getServerNow(), 0)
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
