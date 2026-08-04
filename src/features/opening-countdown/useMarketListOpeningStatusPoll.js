import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { NavigationContext } from '@react-navigation/native'

import { queryStockhomeOpenStatusInfo } from '@/api/us-trade'
import { getServerNow, subscribeServerClock } from '@/features/server-clock'
import { pickOpenStatus } from './openingFields'
import {
    OPEN_STATUS_INFO_OPENED,
    buildStatusInfoMatchKey,
    getListOpeningCountdownTarget,
    resolveStatusInfoRequestItem,
    shouldShowListOpeningCountdownFromHttp,
} from './statusInfoMapping'

const POLL_INTERVAL_MS = 3000

/** 无 Navigation 时视为 focused（如部分 Modal）；有则跟随 focus/blur */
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

function normalizeStatusInfoRow(row) {
    if (!row || typeof row !== 'object') return null
    return {
        type: row.type,
        symbolType: row.symbolType ?? row.symbol_type,
        symbolCode: row.symbolCode ?? row.symbol_code,
        openStatus: row.openStatus ?? row.open_status,
    }
}

function isStatusInfoOpened(row) {
    return Number(normalizeStatusInfoRow(row)?.openStatus) === OPEN_STATUS_INFO_OPENED
}

function statusInfoRowsMatch(entry, row) {
    const normalized = normalizeStatusInfoRow(row)
    if (!normalized) return false
    if (buildStatusInfoMatchKey(entry) === buildStatusInfoMatchKey(normalized)) return true
    // 兜底：type + symbolCode 一致（兼容 symbolType 缺失/不一致）
    return (
        Number(normalized.type) === Number(entry.type) &&
        String(normalized.symbolCode || '')
            .trim()
            .toUpperCase() ===
            String(entry.symbolCode || '')
                .trim()
                .toUpperCase()
    )
}

/**
 * 行情/选币列表开盘倒计时：HTTP 首屏展示；到期入队批量轮询 status；
 * openStatus=1 / 列表 HTTP 已开盘 / 入队后 WS 再推到该币对 → 卸载并出队。
 * 页面失焦或 enabled=false 时暂停轮询（队列保留，回焦后继续）。
 */
export function useMarketListOpeningStatusPoll({
    mainTabKey,
    categoryKey,
    quoteMap,
    getItemKey,
    items,
    enabled = true,
    resolveRequestItem,
} = {}) {
    const isFocused = useNavigationFocused()
    const pollingEnabled = enabled && isFocused

    const [openedKeys, setOpenedKeys] = useState(() => ({}))
    const [queueVersion, setQueueVersion] = useState(0)
    const pollQueueRef = useRef(new Map())
    const inFlightRef = useRef(false)
    const openedKeysRef = useRef(openedKeys)
    const getItemKeyRef = useRef(getItemKey)
    const resolveRequestItemRef = useRef(resolveRequestItem)
    getItemKeyRef.current = getItemKey
    resolveRequestItemRef.current = resolveRequestItem
    openedKeysRef.current = openedKeys

    const bumpQueue = useCallback(() => {
        setQueueVersion((v) => v + 1)
    }, [])

    const quoteMapRef = useRef(quoteMap)
    quoteMapRef.current = quoteMap

    const markOpenedAndDequeue = useCallback(
        (itemKeys) => {
            const keys = Array.isArray(itemKeys) ? itemKeys : [itemKeys]
            const nextOpened = {}
            let removed = false
            keys.forEach((itemKey) => {
                if (!itemKey) return
                if (pollQueueRef.current.delete(itemKey)) removed = true
                nextOpened[itemKey] = true
            })
            if (Object.keys(nextOpened).length) {
                setOpenedKeys((prev) => ({ ...prev, ...nextOpened }))
            }
            if (removed) bumpQueue()
        },
        [bumpQueue],
    )

    const clearAll = useCallback(() => {
        pollQueueRef.current.clear()
        setOpenedKeys({})
        bumpQueue()
    }, [bumpQueue])

    useEffect(() => {
        clearAll()
    }, [mainTabKey, categoryKey, clearAll])

    const enqueueExpired = useCallback(
        (item) => {
            if (!enabled || !item) return
            const keyFn = getItemKeyRef.current
            if (typeof keyFn !== 'function') return
            const itemKey = keyFn(item)
            if (!itemKey) return
            if (openedKeysRef.current[itemKey]) return
            if (pollQueueRef.current.has(itemKey)) return
            if (!shouldShowListOpeningCountdownFromHttp(item)) return

            const resolveFn =
                typeof resolveRequestItemRef.current === 'function'
                    ? resolveRequestItemRef.current
                    : resolveStatusInfoRequestItem
            const mapped = resolveFn({
                mainTab: mainTabKey,
                category: categoryKey,
                item,
            })
            if (!mapped?.symbolCode) return

            pollQueueRef.current.set(itemKey, {
                itemKey,
                type: mapped.type,
                symbolType: mapped.symbolType,
                symbolCode: mapped.symbolCode,
                // 入队时已有的 quote；仅之后的新推送才触发卸载
                quoteAtEnqueue: quoteMapRef.current?.[itemKey] ?? null,
            })
            bumpQueue()
        },
        [bumpQueue, categoryKey, enabled, mainTabKey],
    )

    // 轮询：页面聚焦且队列非空时 3s 一批
    useEffect(() => {
        if (!pollingEnabled) return undefined
        if (pollQueueRef.current.size === 0) return undefined

        let cancelled = false

        const runPoll = async () => {
            if (cancelled || inFlightRef.current) return
            const entries = Array.from(pollQueueRef.current.values())
            if (!entries.length) return

            inFlightRef.current = true
            try {
                const res = await queryStockhomeOpenStatusInfo({
                    list: entries.map(({ type, symbolType, symbolCode }) => ({
                        type,
                        symbolType,
                        symbolCode,
                    })),
                })
                if (cancelled) return

                const ok =
                    res?.extra?.code === 0 ||
                    res?.code === 0 ||
                    res?.success === true
                if (!ok) return

                const dataList = Array.isArray(res?.data)
                    ? res.data
                    : Array.isArray(res?.data?.list)
                      ? res.data.list
                      : []

                const openedItemKeys = []
                entries.forEach((entry) => {
                    const hit = dataList.find(
                        (row) => isStatusInfoOpened(row) && statusInfoRowsMatch(entry, row),
                    )
                    if (!hit) return
                    openedItemKeys.push(entry.itemKey)
                })

                if (openedItemKeys.length) markOpenedAndDequeue(openedItemKeys)
            } catch (error) {
                if (!cancelled) {
                    console.warn('[useMarketListOpeningStatusPoll] poll failed:', error)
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
    }, [bumpQueue, markOpenedAndDequeue, pollingEnabled, queueVersion])

    // 列表 HTTP 已开盘 → 出队停轮询
    useEffect(() => {
        if (!pollingEnabled) return
        if (!Array.isArray(items) || items.length === 0) return
        if (pollQueueRef.current.size === 0) return

        const keyFn = getItemKeyRef.current
        if (typeof keyFn !== 'function') return

        const openedItemKeys = []
        items.forEach((item) => {
            const itemKey = keyFn(item)
            if (!itemKey || !pollQueueRef.current.has(itemKey)) return
            if (pickOpenStatus(item) !== 1) return
            openedItemKeys.push(itemKey)
        })

        if (openedItemKeys.length) markOpenedAndDequeue(openedItemKeys)
    }, [items, markOpenedAndDequeue, pollingEnabled, queueVersion])

    // 入队后 WS 再推到该币对 → 卸载出队（不校验有效价）
    useEffect(() => {
        if (!pollingEnabled || !quoteMap) return
        if (pollQueueRef.current.size === 0) return

        const openedItemKeys = []
        pollQueueRef.current.forEach((entry, itemKey) => {
            const quote = quoteMap[itemKey]
            if (quote == null) return
            // 仍是入队时那份引用 → 还没有新推送
            if (entry.quoteAtEnqueue != null && quote === entry.quoteAtEnqueue) return
            openedItemKeys.push(itemKey)
        })

        if (openedItemKeys.length) markOpenedAndDequeue(openedItemKeys)
    }, [markOpenedAndDequeue, pollingEnabled, quoteMap, queueVersion])

    const isDismissed = useCallback((itemKey) => !!openedKeys[itemKey], [openedKeys])

    const getRowCountdownState = useCallback(
        (item) => {
            const keyFn = getItemKeyRef.current
            const itemKey = typeof keyFn === 'function' ? keyFn(item) : ''
            const openTime = getListOpeningCountdownTarget(item)
            const showFromHttp = shouldShowListOpeningCountdownFromHttp(item)
            const dismissed = itemKey ? !!openedKeys[itemKey] : false
            return {
                itemKey,
                openTime,
                /** info / WS 卸载后均为 true；跳转时可据此伪造 open_status=1 */
                gateReleased: dismissed || pickOpenStatus(item) === OPEN_STATUS_INFO_OPENED,
                showCountdown: showFromHttp && !dismissed && openTime != null,
            }
        },
        [openedKeys],
    )

    const enrichItemForNavigation = useCallback(
        (item) => {
            if (!item || typeof item !== 'object') return item
            const keyFn = getItemKeyRef.current
            const itemKey = typeof keyFn === 'function' ? keyFn(item) : ''
            const dismissed = itemKey ? !!openedKeys[itemKey] : false
            const httpStatus = pickOpenStatus(item)
            if (!dismissed && httpStatus !== OPEN_STATUS_INFO_OPENED) return item
            return {
                ...item,
                openStatus: OPEN_STATUS_INFO_OPENED,
                open_status: OPEN_STATUS_INFO_OPENED,
            }
        },
        [openedKeys],
    )

    return useMemo(
        () => ({
            enqueueExpired,
            isDismissed,
            getRowCountdownState,
            enrichItemForNavigation,
            clearAll,
            queueSize: pollQueueRef.current.size,
            queueVersion,
            pollingEnabled,
        }),
        [
            clearAll,
            enrichItemForNavigation,
            enqueueExpired,
            getRowCountdownState,
            isDismissed,
            pollingEnabled,
            queueVersion,
        ],
    )
}

/**
 * 行级：到点后入队（含进页已过期）。
 */
export function useEnqueueOpeningCountdownOnExpire({
    enabled,
    openTime,
    item,
    enqueueExpired,
}) {
    const enqueuedRef = useRef(false)

    useEffect(() => {
        enqueuedRef.current = false
    }, [openTime, item?.symbol, item?.product, item?.favoriteType])

    useEffect(() => {
        if (!enabled || !openTime || typeof enqueueExpired !== 'function') return undefined

        const tryEnqueue = () => {
            if (enqueuedRef.current) return
            if (getServerNow() < Number(openTime)) return
            enqueuedRef.current = true
            enqueueExpired(item)
        }

        tryEnqueue()
        const remaining = Number(openTime) - getServerNow()
        if (remaining <= 0) return undefined

        const timer = setTimeout(tryEnqueue, remaining + 16)
        const unsubscribe = subscribeServerClock(tryEnqueue)
        return () => {
            clearTimeout(timer)
            unsubscribe()
        }
    }, [enabled, enqueueExpired, item, openTime])
}

export default useMarketListOpeningStatusPoll
