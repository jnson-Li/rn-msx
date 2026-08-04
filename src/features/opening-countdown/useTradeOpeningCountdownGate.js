import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { NavigationContext } from '@react-navigation/native'

import { queryStockhomeOpenStatusInfo } from '@/api/us-trade'
import { getServerNow, subscribeServerClock } from '@/features/server-clock'
import { pickOpenStatus, pickOpenTime, resolveOpenTime } from './openingFields'
import { isDedicatedTradeTicker } from './tradeTickerSources'
import {
    OPEN_STATUS_INFO_OPENED,
    resolveStatusInfoByTradeMode,
    shouldShowListOpeningCountdownFromHttp,
} from './statusInfoMapping'

const POLL_INTERVAL_MS = 1000

/** 无 Navigation 时视为 focused；有则跟随 focus/blur（离开 K 线/交易页即停轮询） */
function useNavigationFocused() {
    const navigation = useContext(NavigationContext)
    const [focused, setFocused] = useState(() => (navigation ? navigation.isFocused() : true))

    useEffect(() => {
        if (!navigation) {
            setFocused(true)
            return undefined
        }

        setFocused(navigation.isFocused())
        const unsubscribeFocus = navigation.addListener('focus', () => setFocused(true))
        const unsubscribeBlur = navigation.addListener('blur', () => setFocused(false))
        return () => {
            unsubscribeFocus()
            unsubscribeBlur()
        }
    }, [navigation])

    return focused
}

/**
 * 合并 prop / source 的开盘状态。
 * - 详情 HTTP source 带显式 1|2 时以详情为准（可纠正列表伪造的 1）
 * - 仅当 source 无显式状态时，才用 prop（路由种子，含门闸伪造的 1）兜底首屏
 */
function resolveHttpSource({ source, openStatus, openTime, targetTimestamp }) {
    const fromProp = pickOpenStatus({ openStatus, open_status: openStatus })
    const fromSource = pickOpenStatus(source)
    const status = fromSource ?? fromProp

    const time = pickOpenTime(source) ?? resolveOpenTime(openTime ?? targetTimestamp)
    return {
        openStatus: status,
        openTime: time,
        httpItem: {
            ...(source && typeof source === 'object' ? source : {}),
            openStatus: status,
            open_status: status,
            openTime: time,
            open_time: time,
        },
    }
}

function normalizeStatusInfoRow(row) {
    if (!row || typeof row !== 'object') return null
    return {
        type: row.type,
        symbolType: row.symbolType ?? row.symbol_type,
        symbolCode: row.symbolCode ?? row.symbol_code,
        openStatus: row.openStatus ?? row.open_status,
    }
}

/**
 * 交易页 / K 线详情开盘门闸：
 * - 首屏可用路由种子（含列表 info/WS 卸载后伪造的 open_status=1），避免闪倒计时
 * - 详情 HTTP 带回显式 open_status 后以详情为准（可纠正伪造的 1）
 * - 到期后轮询 status；页面失焦暂停轮询
 * - 到期后该币对专用 WS 有推送或 status/HTTP=1 → 卸载
 */
export function useTradeOpeningCountdownGate({
    mode,
    symbol,
    source,
    openStatus: openStatusProp,
    openTime: openTimeProp,
    targetTimestamp,
    ticker,
    tickerPrice,
    enabled = true,
} = {}) {
    const isFocused = useNavigationFocused()
    const [dismissed, setDismissed] = useState(false)
    const [polling, setPolling] = useState(false)
    const [nowTick, setNowTick] = useState(() => getServerNow())
    const inFlightRef = useRef(false)
    const tickerAtPollStartRef = useRef(undefined)
    const tickerPriceAtPollStartRef = useRef(undefined)
    const tickerRef = useRef(ticker)
    const tickerPriceRef = useRef(tickerPrice)
    tickerRef.current = ticker
    tickerPriceRef.current = tickerPrice
    const symbolKey = String(symbol || source?.symbol || '').trim()

    useEffect(() => {
        setDismissed(false)
        setPolling(false)
        setNowTick(getServerNow())
        tickerAtPollStartRef.current = undefined
        tickerPriceAtPollStartRef.current = undefined
    }, [mode, symbolKey])

    const { openStatus, openTime, httpItem } = useMemo(
        () =>
            resolveHttpSource({
                source,
                openStatus: openStatusProp,
                openTime: openTimeProp,
                targetTimestamp,
            }),
        [openStatusProp, openTimeProp, source, targetTimestamp],
    )

    const showFromHttp = shouldShowListOpeningCountdownFromHttp(httpItem)
    const expired = openTime != null && nowTick >= Number(openTime)
    // 页面在前台才跑到期逻辑 / 轮询 / WS 卸载
    const active = enabled && isFocused

    // HTTP 已开盘 → 立即放行并停轮询（详情优先）
    useEffect(() => {
        if (openStatus === 1) {
            setDismissed(true)
            setPolling(false)
        }
    }, [openStatus])

    // 到点进入轮询态；快照当前 ticker，仅之后的新推送可卸载
    useEffect(() => {
        if (!active || dismissed || !showFromHttp || openTime == null || openStatus === 1) {
            if (!active || !showFromHttp || openStatus === 1 || dismissed) {
                setPolling(false)
            }
            return undefined
        }

        const arm = () => {
            const now = getServerNow()
            setNowTick(now)
            if (now >= Number(openTime)) {
                setPolling((prev) => {
                    if (!prev) {
                        tickerAtPollStartRef.current = tickerRef.current
                        tickerPriceAtPollStartRef.current = tickerPriceRef.current
                    }
                    return true
                })
            }
        }

        arm()
        const remaining = Number(openTime) - getServerNow()
        if (remaining <= 0) return undefined

        const timer = setTimeout(arm, remaining + 16)
        const unsubscribe = subscribeServerClock(arm)
        return () => {
            clearTimeout(timer)
            unsubscribe()
        }
    }, [active, dismissed, openStatus, openTime, showFromHttp])

    // 轮询 status（仅前台）
    useEffect(() => {
        if (!active || dismissed || !polling || !showFromHttp || openStatus === 1) {
            return undefined
        }

        const requestItem = resolveStatusInfoByTradeMode(mode, symbolKey)
        if (!requestItem) return undefined

        let cancelled = false

        const runPoll = async () => {
            if (cancelled || inFlightRef.current) return
            inFlightRef.current = true
            try {
                const res = await queryStockhomeOpenStatusInfo({
                    list: [requestItem],
                })
                if (cancelled) return

                const ok = res?.extra?.code === 0 || res?.code === 0 || res?.success === true
                if (!ok) return

                const dataList = Array.isArray(res?.data)
                    ? res.data
                    : Array.isArray(res?.data?.list)
                      ? res.data.list
                      : []
                const hit = dataList.find((row) => {
                    const normalized = normalizeStatusInfoRow(row)
                    if (!normalized) return false
                    return (
                        Number(normalized.type) === Number(requestItem.type) &&
                        Number(normalized.symbolType) === Number(requestItem.symbolType) &&
                        String(normalized.symbolCode || '')
                            .trim()
                            .toUpperCase() ===
                            String(requestItem.symbolCode || '')
                                .trim()
                                .toUpperCase()
                    )
                })
                if (
                    hit &&
                    Number(normalizeStatusInfoRow(hit)?.openStatus) === OPEN_STATUS_INFO_OPENED
                ) {
                    setDismissed(true)
                    setPolling(false)
                }
            } catch (error) {
                if (!cancelled) {
                    console.warn('[useTradeOpeningCountdownGate] poll failed:', error)
                }
            } finally {
                inFlightRef.current = false
            }
        }

        runPoll()
        const timer = setInterval(runPoll, POLL_INTERVAL_MS)
        return () => {
            cancelled = true
            clearInterval(timer)
        }
    }, [active, dismissed, mode, openStatus, polling, showFromHttp, symbolKey])

    // 倒计时结束后：仅该币对「专用」WS 有新推送 → 卸载
    useEffect(() => {
        if (!active || dismissed || !polling || !showFromHttp || openStatus === 1) return

        if (ticker !== undefined) {
            if (!isDedicatedTradeTicker(ticker)) return
            if (ticker === tickerAtPollStartRef.current) return
            setDismissed(true)
            setPolling(false)
            return
        }

        if (tickerPrice === undefined || tickerPrice === null || tickerPrice === '') return
        if (Object.is(tickerPrice, tickerPriceAtPollStartRef.current)) return
        setDismissed(true)
        setPolling(false)
    }, [active, dismissed, openStatus, polling, showFromHttp, ticker, tickerPrice])

    // 已开盘或已卸载则不再展示倒计时
    const showCountdown =
        enabled && showFromHttp && !dismissed && openStatus !== 1 && openTime != null
    const contentVisible = !showCountdown

    return useMemo(
        () => ({
            showCountdown,
            contentVisible,
            openTime,
            openStatus,
            polling: polling && active,
            expired,
            dismissed,
            visible: showCountdown,
            targetTimestamp: openTime,
            holdingZero: polling && active && expired,
        }),
        [active, contentVisible, dismissed, expired, openStatus, openTime, polling, showCountdown],
    )
}

export default useTradeOpeningCountdownGate
