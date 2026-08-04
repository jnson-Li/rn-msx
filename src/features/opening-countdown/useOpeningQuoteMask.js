import { useCallback, useEffect, useState } from 'react'

import { OPEN_STATUS_NOT_OPENED, pickOpenStatus, pickOpenTime } from './openingFields'

/**
 * K 线详情报价区是否与开盘倒计时同步遮罩。
 * - HTTP 显式未开盘(2)且有 open_time → 立刻遮价（不依赖倒计时面板先挂载）
 * - OpeningCountdownPanel contentVisible=true（倒计时卸载）→ 解锁，恢复报价
 * - 换币重置
 *
 * @param {string} symbolKey
 * @param {...object|null|undefined} sources 详情 / 路由种子等，按优先级传入
 */
export function useOpeningQuoteMask(symbolKey, ...sources) {
    const [countdownContentVisible, setCountdownContentVisible] = useState(null)

    let status
    let openTime
    for (const source of sources) {
        if (status == null) status = pickOpenStatus(source)
        if (openTime == null) openTime = pickOpenTime(source)
    }

    const httpShouldShowCountdown = status === OPEN_STATUS_NOT_OPENED && openTime != null

    useEffect(() => {
        setCountdownContentVisible(null)
    }, [symbolKey])

    // 详情晚于面板到达时：若面板曾在「无状态」阶段报 visible=true，收回后改跟 HTTP 遮价
    useEffect(() => {
        if (!httpShouldShowCountdown) return
        setCountdownContentVisible((prev) => (prev === true ? null : prev))
    }, [httpShouldShowCountdown])

    const onOpeningContentVisibleChange = useCallback((visible) => {
        setCountdownContentVisible(!!visible)
    }, [])

    // 面板尚未回调时：跟 HTTP；有回调后：跟面板（卸载即解锁）
    const maskQuoteForOpening =
        countdownContentVisible == null ? httpShouldShowCountdown : !countdownContentVisible

    return {
        maskQuoteForOpening,
        onOpeningContentVisibleChange,
    }
}

export default useOpeningQuoteMask
