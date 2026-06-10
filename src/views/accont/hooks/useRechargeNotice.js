import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useIsFocused, useNavigation } from '@react-navigation/native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { getRechargeStatus } from '@/api/accont'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'

const STORAGE_KEY_PREFIX = 'recharge_notice_cache_v3'
const POLL_INTERVAL_MS = 60 * 1000
const PROCESSING_TO_SUCCESS_MS = 60 * 1000
const SUCCESS_DISPLAY_MS = 10 * 60 * 1000
const MAX_DISPLAY = 2

function normalizeStatus(status) {
    const nextStatus = Number(status)
    return Number.isFinite(nextStatus) ? nextStatus : -1
}

function toFiniteNumber(value) {
    const nextValue = Number(value)
    return Number.isFinite(nextValue) ? nextValue : null
}

function getNoticeKey(item) {
    return item?.orderNo || item?.id
}

function parseServerCreatedAt(item, fallback = null) {
    const timestamp = toFiniteNumber(item?.timestamp)
    if (timestamp && timestamp > 0) return timestamp

    const rawTextTime = item?.time ?? item?.serverTime ?? item?.createdAt
    if (typeof rawTextTime === 'string' && rawTextTime) {
        const parsed = Date.parse(rawTextTime.replace(' ', 'T'))
        if (Number.isFinite(parsed)) return parsed
    }

    return fallback
}

function sortByServerCreatedAtDesc(items) {
    return [...items].sort(
        (a, b) => (b.serverCreatedAt ?? b.timestamp ?? 0) - (a.serverCreatedAt ?? a.timestamp ?? 0),
    )
}

function normalizeCachedItem(item) {
    return {
        ...item,
        status: normalizeStatus(item?.status),
        createdAt: toFiniteNumber(item?.createdAt),
        processingStartedAt: toFiniteNumber(item?.processingStartedAt),
        serverCreatedAt: parseServerCreatedAt(item, null),
        dismissed: Boolean(item?.dismissed),
    }
}

function getFirstSeenAt(item, fallback = Date.now()) {
    return item.createdAt ?? fallback
}

function getCompletedVisibleUntil(item) {
    const status = normalizeStatus(item.status)
    const firstSeenAt = getFirstSeenAt(item)

    // Completed items stay visible for 10 minutes from first seen.
    if (status === 1) {
        return firstSeenAt + SUCCESS_DISPLAY_MS
    }

    // Processing items show for 1 minute, then as completed for 10 minutes.
    if (status === 2) {
        const startedAt = item.processingStartedAt ?? firstSeenAt
        return startedAt + PROCESSING_TO_SUCCESS_MS + SUCCESS_DISPLAY_MS
    }

    return null
}

function getDisplayStatus(item, now) {
    const status = normalizeStatus(item.status)

    // Only completed items can be dismissed by tapping.
    if (item.dismissed) return null

    if (status === 1) {
        return now <= getFirstSeenAt(item) + SUCCESS_DISPLAY_MS ? 'completed' : null
    }

    if (status === 2) {
        const startedAt = item.processingStartedAt ?? getFirstSeenAt(item, now)
        const successAt = startedAt + PROCESSING_TO_SUCCESS_MS
        const completedUntil = successAt + SUCCESS_DISPLAY_MS

        if (now < successAt) return 'processing'
        if (now <= completedUntil) return 'completed'
        return null
    }

    return null
}

function isCacheExpired(item, now) {
    const visibleUntil = getCompletedVisibleUntil(item)
    if (visibleUntil == null) return true
    return now > visibleUntil
}

function mergeNoticeItem(existing, apiItem, seenNow) {
    const nextStatus = normalizeStatus(apiItem.status)
    const createdAt = existing?.createdAt ?? seenNow
    const serverCreatedAt = parseServerCreatedAt(apiItem, existing?.serverCreatedAt ?? null)

    return {
        ...existing,
        ...apiItem,
        status: nextStatus,
        createdAt,
        processingStartedAt:
            nextStatus === 2
                ? (existing?.processingStartedAt ?? seenNow)
                : existing?.processingStartedAt,
        serverCreatedAt,
        // Once a notice is dismissed after showing as completed, keep it hidden
        // even if the backend still returns status=2 for the same orderNo.
        dismissed: Boolean(existing?.dismissed),
    }
}

function buildTrackedItems(cacheItems, apiList, seenNow) {
    const cacheMap = new Map(cacheItems.map((item) => [getNoticeKey(item), item]))
    const latestApiItems = sortByServerCreatedAtDesc(
        apiList.filter((item) => getNoticeKey(item) != null),
    ).slice(0, MAX_DISPLAY)

    return latestApiItems.map((apiItem) => {
        const existing = cacheMap.get(getNoticeKey(apiItem))
        return mergeNoticeItem(existing, apiItem, seenNow)
    })
}

function pruneExpiredItems(items, now) {
    return items.filter((item) => !isCacheExpired(item, now))
}

function needsTimeTick(items, now) {
    return items.some((item) => {
        const displayStatus = getDisplayStatus(item, now)
        return displayStatus === 'processing' || displayStatus === 'completed'
    })
}

export function useRechargeNotice() {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const isFocused = useIsFocused()
    const userEmail = useSelector((state) => state.user.userInfo?.email || 'guest')
    const storageKey = `${STORAGE_KEY_PREFIX}:${userEmail}`

    const [items, setItems] = useState([])
    const [cacheReady, setCacheReady] = useState(false)
    const [now, setNow] = useState(() => Date.now())
    const itemsRef = useRef(items)
    itemsRef.current = items

    // Local cache only stores the UI timing state for the latest two notices.
    const persist = useCallback(
        async (nextItems, at = Date.now()) => {
            const normalized = nextItems.map(normalizeCachedItem)
            const pruned = pruneExpiredItems(normalized, at)
            itemsRef.current = pruned
            setItems(pruned)
            try {
                await AsyncStorage.setItem(storageKey, JSON.stringify(pruned))
            } catch {
                // Keep in-memory state even if persistence fails.
            }
        },
        [storageKey],
    )

    useEffect(() => {
        let cancelled = false

        setCacheReady(false)
        setItems([])
        itemsRef.current = []

        AsyncStorage.getItem(storageKey)
            .then((raw) => {
                if (cancelled) return

                if (raw) {
                    try {
                        const parsed = JSON.parse(raw)
                        if (Array.isArray(parsed)) {
                            const normalized = parsed.map(normalizeCachedItem)
                            const pruned = pruneExpiredItems(normalized, Date.now())
                            setItems(pruned)
                            itemsRef.current = pruned
                            if (pruned.length !== parsed.length) {
                                void AsyncStorage.setItem(storageKey, JSON.stringify(pruned))
                            }
                        }
                    } catch {
                        // Ignore broken cache and continue with an empty list.
                    }
                }

                setCacheReady(true)
            })
            .catch(() => setCacheReady(true))

        return () => {
            cancelled = true
        }
    }, [storageKey])

    // Poll the API every minute and always rebuild the tracked set from the latest two notices.
    const fetchAndMerge = useCallback(async () => {
        const seenNow = Date.now()
        try {
            const res = await getRechargeStatus()
            const apiList = Array.isArray(res?.data) ? res.data : []
            const trackedItems = buildTrackedItems(itemsRef.current, apiList, seenNow)
            await persist(trackedItems, seenNow)
        } catch {
            // Keep showing local cache if the request fails.
        }
    }, [persist])

    const handleDebugReset = useCallback(async () => {
        const resetAt = Date.now()
        itemsRef.current = []
        setItems([])
        setNow(resetAt)
        try {
            await AsyncStorage.removeItem(storageKey)
        } catch {
            // Ignore local cache cleanup failures during manual debugging.
        }
        await fetchAndMerge()
    }, [fetchAndMerge, storageKey])

    useEffect(() => {
        if (!isFocused || !cacheReady) return

        fetchAndMerge()
        const timer = setInterval(fetchAndMerge, POLL_INTERVAL_MS)
        return () => clearInterval(timer)
    }, [isFocused, cacheReady, fetchAndMerge])

    useEffect(() => {
        if (!needsTimeTick(items, now)) return
        const timer = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(timer)
    }, [items, now])

    useEffect(() => {
        const currentNow = Date.now()
        const pruned = pruneExpiredItems(items, currentNow)
        if (pruned.length === items.length) return
        persist(pruned, currentNow)
    }, [items, persist, now])

    const formatTitle = useCallback(
        (item) => {
            const amount = formatNumberWithCommasFixed2(item.amount, '0.00', 2)
            const IsRwA =
                item.network && item.network.toLowerCase() === 'base' && item.coin !== 'USDT'
                    ? 'RWA'
                    : item.network
            return `${IsRwA} ${t('ipo_subscribe_deposit')} ${amount} ${item.coin}`
        },
        [t],
    )

    const displayItems = useMemo(() => {
        return sortByServerCreatedAtDesc(items)
            .map((item) => ({
                id: getNoticeKey(item),
                title: formatTitle(item),
                status: getDisplayStatus(item, now),
                raw: item,
            }))
            .filter((item) => item.status != null)
            .slice(0, MAX_DISPLAY)
    }, [items, now, formatTitle])

    const handleItemPress = useCallback(
        async (item) => {
            const displayStatus = getDisplayStatus(item.raw, Date.now())

            // Completed items disappear after tapping. Processing items only navigate.
            if (displayStatus === 'completed') {
                const next = itemsRef.current.map((entry) =>
                    getNoticeKey(entry) === getNoticeKey(item.raw)
                        ? { ...entry, dismissed: true }
                        : entry,
                )
                await persist(next, Date.now())
            }

            const detailStatus =
                displayStatus === 'completed' ? 1 : displayStatus === 'failed' ? 0 : 2

            navigation.navigate('TransactionDetail', {
                type: 2,
                statusScheme: 'notice',
                ...item.raw,
                status: detailStatus,
            })
        },
        [navigation, persist],
    )

    return { displayItems, handleItemPress, handleDebugReset }
}
