/**
 * useRechargeNotice — 账户页「最近充值状态」数据与展示逻辑
 *
 * 职责概览：
 *  1. 页面聚焦时请求 getRechargeStatus，与本地缓存合并
 *  2. 无轮询；处理中 → 15s 后 UI 假变为成功（后端暂无真实处理中监听）
 *  3. 成功态：未点击展示 10 分钟后自动隐藏；点击后 dismiss 并跳转充值记录
 *  4. 最多展示 2 条，按 create_time 倒序
 *  5. 已隐藏（点击 / 超时）记录在缓存中保留 3 天以防接口复活，超过 3 天自动清理
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useTranslation } from 'react-i18next'
import { getRechargeStatus } from '@/api/accont'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'

/** AsyncStorage 缓存 key，持久化充值通知列表及 dismiss / autoHidden 状态 */
const STORAGE_KEY = 'recharge_notice_cache_v1'
/** 处理中（status=2）在 UI 上维持多久后假变为成功 */
const PROCESSING_TO_SUCCESS_MS = 15 * 1000
/** 成功态在 UI 上默认展示多久（用户未点击时） */
const SUCCESS_DISPLAY_MS = 10 * 60 * 1000
/** 已隐藏记录在缓存中最多保留多久，超时直接删除 */
const HIDDEN_RETENTION_MS = 3 * 24 * 60 * 60 * 1000
/** 列表最多展示条数 */
const MAX_DISPLAY = 2

/**
 * 计算某条记录在 UI 上「成功态」的截止展示时间戳（ms）
 * 用于判断是否需要继续跑秒级计时器，本身不决定当前是否展示。
 *
 * @param {object} item - 缓存中的单条充值通知
 * @returns {number | null} 截止时刻；非成功相关状态返回 null
 */
function getSuccessVisibleUntil(item) {
    if (item.status === 1) {
        const seenAt = item.firstSeenAt ?? item.create_time
        return seenAt + SUCCESS_DISPLAY_MS
    }
    if (item.status === 2) {
        const startedAt = item.processingStartedAt ?? item.firstSeenAt ?? Date.now()
        // 处理中：先等 15s 假成功，再展示 10 分钟
        return startedAt + PROCESSING_TO_SUCCESS_MS + SUCCESS_DISPLAY_MS
    }
    return null
}

/**
 * 根据当前时间与记录状态，计算该条在 UI 上应展示的样式状态。
 *
 * @param {object} item - 缓存记录（含 status / dismissed / autoHidden 等）
 * @param {number} now - 当前时间戳（ms）
 * @returns {'processing' | 'completed' | 'failed' | null}
 *   - processing：展示「处理中」
 *   - completed：展示「成功」
 *   - failed：展示「失败」
 *   - null：不应展示（已 dismiss、已超时、autoHidden）
 */
function getDisplayStatus(item, now) {
    if (item.dismissed || item.autoHidden) return null

    if (item.status === 0) return 'failed'

    if (item.status === 1) {
        const seenAt = item.firstSeenAt ?? item.create_time
        if (now - seenAt > SUCCESS_DISPLAY_MS) return null
        return 'completed'
    }

    if (item.status === 2) {
        const startedAt = item.processingStartedAt ?? item.firstSeenAt ?? now
        const successAt = startedAt + PROCESSING_TO_SUCCESS_MS
        if (now < successAt) return 'processing'
        if (now - successAt > SUCCESS_DISPLAY_MS) return null
        return 'completed'
    }

    return null
}

/**
 * 清理已隐藏超过保留期的记录。
 * 隐藏态包括用户点击（dismissed）与成功超时（autoHidden）。
 *
 * @param {object[]} items - 缓存列表
 * @param {number} now - 当前时间戳（ms）
 * @returns {object[]} 清理后的列表
 */
function pruneStaleHiddenItems(items, now) {
    return items.filter((item) => {
        if (!item.dismissed && !item.autoHidden) return true
        const hiddenAt = item.hiddenAt ?? item.firstSeenAt ?? item.create_time ?? now
        return now - hiddenAt <= HIDDEN_RETENTION_MS
    })
}

/**
 * 合并接口数据时，判断是否应跳过更新某条已有缓存。
 * 防止用户已点击隐藏或已超时自动隐藏的记录，被下次接口请求「复活」。
 *
 * @param {object | undefined} existing - 本地已有记录
 * @param {number} now - 当前时间戳
 * @returns {boolean} true 表示保留本地记录、不应用接口新数据
 */
function shouldSkipMerge(existing, now) {
    if (!existing) return false
    if (existing.dismissed || existing.autoHidden) return true
    if (existing.status === 0) return false
    return getDisplayStatus(existing, now) === null
}

/**
 * 将接口返回的单条通知与本地缓存合并为一条完整记录。
 *
 * @param {object | undefined} existing - 本地已有记录（无则为新通知）
 * @param {object} apiItem - 接口返回字段：id / network / amount / status / create_time
 * @param {number} now - 合并发生时刻，用于写入 firstSeenAt / processingStartedAt
 * @returns {object} 合并后的缓存条目
 */
function mergeNoticeItem(existing, apiItem, now) {
    if (existing) {
        if (shouldSkipMerge(existing, now)) return existing

        const next = {
            ...existing,
            network: apiItem.network,
            amount: apiItem.amount,
            status: apiItem.status,
            create_time: apiItem.create_time,
        }

        // 首次进入处理中：记录开始时间，供 15s 假成功计时
        if (apiItem.status === 2 && !existing.processingStartedAt) {
            next.processingStartedAt = now
        }

        // 接口从处理中变为真成功时，保留原 firstSeenAt
        if (apiItem.status === 1 && existing.status === 2) {
            next.firstSeenAt = existing.firstSeenAt ?? now
        }

        return next
    }

    // 新通知：初始化本地元数据
    const firstSeenAt = now
    return {
        id: apiItem.id,
        network: apiItem.network,
        amount: apiItem.amount,
        status: apiItem.status,
        create_time: apiItem.create_time,
        firstSeenAt,
        dismissed: false,
        autoHidden: false,
        processingStartedAt: apiItem.status === 2 ? now : undefined,
    }
}

/**
 * 将接口列表与完整本地缓存列表按 id 合并。
 * 仅更新/新增接口返回的 id；未出现在接口中的旧缓存条目原样保留。
 *
 * @param {object[]} cacheItems - 当前本地全部缓存
 * @param {object[]} apiList - 接口 data 数组
 * @param {number} now - 合并时刻
 * @returns {object[]} 合并后的完整列表
 */
function mergeNoticeList(cacheItems, apiList, now) {
    const map = new Map(cacheItems.map((item) => [item.id, item]))

    for (const apiItem of apiList) {
        if (!apiItem?.id) continue
        const existing = map.get(apiItem.id)
        map.set(apiItem.id, mergeNoticeItem(existing, apiItem, now))
    }

    return Array.from(map.values())
}

/**
 * 判断当前是否需要启动 1s 计时器。
 * 仅当存在「处理中倒计时」或「成功态未到期」的记录时才需要刷新 now。
 *
 * @param {object[]} items - 本地缓存列表
 * @param {number} now - 当前时间戳
 * @returns {boolean}
 */
function needsTimeTick(items, now) {
    return items.some((item) => {
        if (item.dismissed || item.autoHidden) return false
        const status = getDisplayStatus(item, now)
        if (status === 'processing') return true
        if (status === 'completed') {
            const until = getSuccessVisibleUntil(item)
            return until != null && now < until
        }
        return false
    })
}

/**
 * 账户页充值状态 Hook
 *
 * @returns {{
 *   displayItems: Array<{ id, title, status, raw }>,
 *   handleItemPress: (item) => Promise<void>
 * }}
 */
export function useRechargeNotice() {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const [items, setItems] = useState([])
    const [cacheReady, setCacheReady] = useState(false)
    const [now, setNow] = useState(() => Date.now())
    const itemsRef = useRef(items)
    itemsRef.current = items

    /**
     * 同步更新内存 state、ref，并写入 AsyncStorage。
     * 写入失败时仍保留内存态，避免 UI 闪一下又消失。
     */
    const persist = useCallback(async (nextItems, at = Date.now()) => {
        const pruned = pruneStaleHiddenItems(nextItems, at)
        itemsRef.current = pruned
        setItems(pruned)
        try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(pruned))
        } catch {
            // 写入失败仍保留内存态，避免 UI 闪烁
        }
    }, [])

    // 挂载时从本地恢复缓存，完成后标记 cacheReady 以允许聚焦请求
    useEffect(() => {
        let cancelled = false
        AsyncStorage.getItem(STORAGE_KEY)
            .then((raw) => {
                if (cancelled) return
                if (raw) {
                    try {
                        const parsed = JSON.parse(raw)
                        if (Array.isArray(parsed)) {
                            const pruned = pruneStaleHiddenItems(parsed, Date.now())
                            setItems(pruned)
                            itemsRef.current = pruned
                            if (pruned.length !== parsed.length) {
                                void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(pruned))
                            }
                        }
                    } catch {
                        // 缓存损坏时忽略，走空列表
                    }
                }
                setCacheReady(true)
            })
            .catch(() => setCacheReady(true))
        return () => {
            cancelled = true
        }
    }, [])

    /**
     * 请求充值通知接口，与当前缓存合并后持久化。
     * 请求失败时不清空本地数据，继续展示上次缓存。
     */
    const fetchAndMerge = useCallback(async () => {
        const currentNow = Date.now()
        try {
            const res = await getRechargeStatus()
            const apiList = Array.isArray(res?.data) ? res.data : []
            const merged = mergeNoticeList(itemsRef.current, apiList, currentNow)
            await persist(merged)
        } catch {
            // 请求失败保留本地缓存展示
        }
    }, [persist])

    // 账户页每次获得焦点且缓存已就绪时，拉取一次接口（无轮询）
    useFocusEffect(
        useCallback(() => {
            if (!cacheReady) return
            fetchAndMerge()
        }, [cacheReady, fetchAndMerge]),
    )

    // 有需要倒计时的记录时，每秒更新 now，驱动处理中→成功、成功 10 分钟消失
    useEffect(() => {
        if (!needsTimeTick(items, now)) return
        const timer = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(timer)
    }, [items, now])

    // 成功态超时未点击：标记 autoHidden 并持久化，防止下次进页被接口数据复活
    useEffect(() => {
        const currentNow = Date.now()
        const toAutoHide = items.filter(
            (item) =>
                !item.dismissed &&
                !item.autoHidden &&
                item.status !== 0 &&
                getDisplayStatus(item, currentNow) === null,
        )
        if (!toAutoHide.length) return

        const hideIds = new Set(toAutoHide.map((i) => i.id))
        persist(
            items.map((item) =>
                hideIds.has(item.id) ? { ...item, autoHidden: true, hiddenAt: Date.now() } : item,
            ),
        )
    }, [now, items, persist])

    /**
     * 生成列表左侧展示文案，如「RWA 充值 0.50 Solana」
     */
    const formatTitle = useCallback(
        (item) => {
            const amount = formatNumberWithCommasFixed2(item.amount, '0.00', 2)
            // return `${t('stonks_stonks100')} ${t('ipo_subscribe_deposit')} ${amount} ${item.network}`
            return `${item.network} ${t('ipo_subscribe_deposit')} ${amount} USDT`
        },
        [t],
    )

    /**
     * 供 UI 使用的展示列表：过滤不可见项 → 按时间倒序 → 最多取 2 条
     */
    const displayItems = useMemo(() => {
        return items
            .map((item) => ({
                id: item.id,
                title: formatTitle(item),
                status: getDisplayStatus(item, now),
                raw: item,
            }))
            .filter((item) => item.status != null)
            .sort((a, b) => b.raw.create_time - a.raw.create_time)
            .slice(0, MAX_DISPLAY)
    }, [items, now, formatTitle])

    /**
     * 用户点击某条通知：标记 dismissed → 持久化 → 跳转充值记录页
     */
    const handleItemPress = useCallback(
        async (item) => {
            const next = itemsRef.current.map((entry) =>
                entry.id === item.raw.id
                    ? { ...entry, dismissed: true, hiddenAt: Date.now() }
                    : entry,
            )
            await persist(next)
            navigation.navigate('RechargeRecord')
        },
        [navigation, persist],
    )

    return { displayItems, handleItemPress }
}
