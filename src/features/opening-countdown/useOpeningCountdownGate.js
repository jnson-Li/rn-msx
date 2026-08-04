import { useEffect, useMemo, useState } from 'react'

import { getServerNow, subscribeServerClock } from '@/features/server-clock'
import { hasValidLastPrice } from './hasValidLastPrice'
import {
    isOpeningContentVisible,
    isOpeningCountdownHoldingZero,
    shouldShowOpeningCountdown,
} from './openingCountdownRules'
import {
    OPEN_STATUS_NOT_OPENED,
    OPEN_STATUS_OPENED,
    normalizeOpenStatus,
    pickOpenStatus,
    pickOpenTime,
    resolveOpenTime,
    resolveOpeningFields,
} from './openingFields'

/**
 * 开盘倒计时门闸：HTTP 首屏 → WS 可接管；任一端 open_status===1 即可卸载。
 * 白名单 / 有效价 / 3 分钟 hold 不再参与显隐。
 *
 * @param {object} params
 * @param {1|2|number|string} [params.openStatus] 1 已开盘 / 2 未开盘
 * @param {number|string} [params.openTime]
 * @param {boolean} [params.hasTradeData] 兼容旧调用，不再影响显隐
 * @param {number|string} [params.lastPrice] 兼容旧调用
 * @param {object} [params.source] HTTP 列表/详情
 * @param {object} [params.liveSource] WS 开盘字段（miniTicker 等）
 */
export function useOpeningCountdownGate({
    openStatus: openStatusProp,
    openTime: openTimeProp,
    hasTradeData: hasTradeDataProp,
    lastPrice,
    source,
    liveSource,
} = {}) {
    const [nowTick, setNowTick] = useState(() => getServerNow())

    // 校时 offset 更新后刷新 now，便于到点态切换
    useEffect(() => subscribeServerClock(() => setNowTick(getServerNow())), [])

    // 每轮渲染先取 WS 原始开盘字段；用原始值做依赖，避免 liveSource 引用不变时漏更新
    const liveOpenStatus = pickOpenStatus(liveSource)
    const liveOpenTime = pickOpenTime(liveSource)

    const fields = useMemo(() => {
        const propStatus = normalizeOpenStatus(openStatusProp)
        const propTime = resolveOpenTime(openTimeProp)

        if (source != null || liveSource != null) {
            const merged = resolveOpeningFields(source, liveSource)
            const hasLive =
                liveOpenStatus === OPEN_STATUS_OPENED ||
                liveOpenStatus === OPEN_STATUS_NOT_OPENED ||
                merged.hasLiveOpenStatus
            const resolvedLiveStatus = liveOpenStatus ?? merged.liveOpenStatus
            const httpStatus = merged.httpOpenStatus ?? propStatus

            // 与显隐一致：HTTP===1 或 WS===1 均视为已开盘
            let openStatus
            if (hasLive) {
                openStatus =
                    httpStatus === OPEN_STATUS_OPENED ||
                    resolvedLiveStatus === OPEN_STATUS_OPENED
                        ? /** @type {1} */ (OPEN_STATUS_OPENED)
                        : resolvedLiveStatus
            } else {
                openStatus = propStatus ?? merged.openStatus
            }

            return {
                openStatus,
                openTime: (liveOpenTime ?? merged.openTime) ?? propTime,
                httpOpenStatus: httpStatus,
                liveOpenStatus: hasLive ? resolvedLiveStatus : undefined,
                hasLiveOpenStatus: hasLive,
            }
        }

        return {
            openStatus: propStatus,
            openTime: propTime,
            httpOpenStatus: propStatus,
            liveOpenStatus: undefined,
            hasLiveOpenStatus: false,
        }
    }, [
        source,
        liveSource,
        liveOpenStatus,
        liveOpenTime,
        openStatusProp,
        openTimeProp,
    ])

    const hasTradeData = useMemo(() => {
        if (typeof hasTradeDataProp === 'boolean') return hasTradeDataProp
        return hasValidLastPrice(lastPrice)
    }, [hasTradeDataProp, lastPrice])

    // 无显式 HTTP status、仅有 openTime 时：到点后需从「倒计时中」切到「00:00:00 等 WS」
    useEffect(() => {
        const ts = resolveOpenTime(fields.openTime)
        if (ts == null || fields.hasLiveOpenStatus) return undefined
        if (
            fields.httpOpenStatus === OPEN_STATUS_OPENED ||
            fields.httpOpenStatus === OPEN_STATUS_NOT_OPENED
        ) {
            return undefined
        }

        const remaining = ts - getServerNow()
        if (remaining <= 0) {
            setNowTick(getServerNow())
            return undefined
        }

        const timer = setTimeout(() => setNowTick(getServerNow()), remaining + 16)
        return () => clearTimeout(timer)
    }, [fields.openTime, fields.hasLiveOpenStatus, fields.httpOpenStatus])

    return useMemo(() => {
        const input = {
            openStatus: fields.openStatus,
            openTime: fields.openTime,
            httpOpenStatus: fields.httpOpenStatus,
            liveOpenStatus: fields.liveOpenStatus,
            hasLiveOpenStatus: fields.hasLiveOpenStatus,
            now: nowTick,
        }
        const showCountdown = shouldShowOpeningCountdown(input)
        const contentVisible = isOpeningContentVisible(input)

        return {
            openStatus: fields.openStatus,
            openTime: fields.openTime,
            httpOpenStatus: fields.httpOpenStatus,
            liveOpenStatus: fields.liveOpenStatus,
            hasLiveOpenStatus: fields.hasLiveOpenStatus,
            hasTradeData,
            isOpeningWhitelist: false,
            showCountdown,
            contentVisible,
            holdingZero: isOpeningCountdownHoldingZero(),
            holdingTimedOut: false,
            holdingStartedAt: null,
            /** @deprecated 与 showCountdown 相同，兼容旧命名 */
            visible: showCountdown,
            targetTimestamp: fields.openTime,
        }
    }, [fields, hasTradeData, nowTick])
}

export default useOpeningCountdownGate
