import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'
import { useSelector } from 'react-redux'
import { markPriceStore } from '@/features/trade/contract/utils/markPriceStore'
import { emitter } from '@/utils/bus'
import tradingSocketService from '@/features/trade/shared/services/socketservice'
import tradeSocketGateway, {
    isQuoteMessageForSubscriptionKey,
} from '@/features/trade/shared/services/tradeSocketGateway'
import { pubSub } from '@/views/contract/utils/pubsub'

const ORDER_BOOK_MAX_LEVELS = 30

/** 设为 false 时不再订阅 depth / 不处理 order_book_update，订单簿无实时推送（排查性能或 WS 时可临时关） */
const ENABLE_ORDER_BOOK_DEPTH_PUSH = true

// 把空值、无效值过滤掉，避免污染行情状态。
const hasValue = (value) => value !== undefined && value !== null && value !== '' && value != 0

// 把周期值转换成 socket 订阅需要的 resolution 格式。
function normalizeResolution(value) {
    return value === 'time' ? '1m' : value || '15m'
}

// 按当前交易模式拼出行情订阅参数。
function resolveQuoteSubscription({ mode, symbol, resolution }) {
    if (!symbol) return null

    if (mode === 'spot') {
        return {
            socketSymbol: symbol,
            socketType: resolveSpotSocketType(symbol),
            resolution,
        }
    }

    if (mode === 'rwaContract') {
        return {
            socketSymbol: symbol,
            socketType: 1,
            resolution,
        }
    }

    return {
        socketSymbol: symbol,
        socketType: 3,
        resolution,
    }
}

// 生成订单簿深度流对应的订阅名称。
function resolveDepthStream(mode, symbol) {
    if (!symbol || mode === 'spot') return null
    if (mode === 'rwaContract') return `${symbol}@depth@stock`
    return `${symbol}@depth@spot`
}

// 根据 symbol 形式推断现货 socketType。
function resolveSpotSocketType(symbol = '') {
    if (symbol.includes('.HK')) return 2
    if (symbol.includes('USDT')) return 3
    return 1
}

// 对单边订单簿做价格排序，供展示或合并时使用。
function sortOrderLevels(levels, side) {
    return [...levels].sort((prev, next) => {
        const prevPrice = Number(prev?.[0] || 0)
        const nextPrice = Number(next?.[0] || 0)
        return side === 'ask' ? prevPrice - nextPrice : nextPrice - prevPrice
    })
}

// 把原始行情消息整理成共享状态需要的结构。
function normalizeQuoteData(data, subscription, mode) {
    return {
        raw: data,
        latestPrice: data.close,
        change: data.change,
        changePercent: data.change_prec,
        symbol: subscription?.socketSymbol,
        mode,
    }
}

/** 与 tradeSocketGateway.subscribeQuote 的 subscriptionKey 一致，用于快照缓存 */
// 生成稳定的行情缓存 key，方便重连后复用最近一次数据。
function quoteSubscriptionStorageKey(subscription) {
    if (
        !subscription?.socketSymbol ||
        subscription.socketType == null ||
        !subscription?.resolution
    ) {
        return null
    }
    return `${subscription.socketType}_${subscription.socketSymbol}_${subscription.resolution}`
}

// 标准化 symbol，方便做 mark price 的模糊匹配。
function normalizeSymbol(value) {
    return String(value || '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
}

// 为当前活跃 symbol 集合生成匹配函数。
function createSymbolMatcher(symbols = []) {
    const normalized = (symbols || []).map((item) => normalizeSymbol(item)).filter(Boolean)

    return (target) => {
        const key = normalizeSymbol(target)
        if (!key) return false
        return normalized.some((item) => key === item || key.includes(item) || item.includes(key))
    }
}

// 向交易实时上下文提供行情数据和轻量订单簿增量数据。
export function useTradeRealtimeMarket({ mode, symbol, marklist = [] }) {
    // 当前订单簿 step 过滤值，由外部调用 setOrderBookStepFilter 设置
    const orderBookStepFilterRef = useRef(null)
    const isFocused = useIsFocused()
    const period = useSelector((state) => state.user.period)
    const resolution = normalizeResolution(period)

    const [market, setMarket] = useState(null)
    const [markPricesMap, setMarkPricesMap] = useState({})
    const [orderBookEntry, setOrderBookEntry] = useState({ data: null, forMode: null })
    const [isConnected, setIsConnected] = useState(false)

    const orderBook = orderBookEntry.forMode === mode ? orderBookEntry.data : null
    const activeDepthStreamRef = useRef(null)
    /** 按完整订阅 key 缓存最近一次合法行情；仅命中同一 key 时恢复，避免串币 */
    const quoteSnapshotByKeyRef = useRef(new Map())

    const quoteSubscription = useMemo(
        () => resolveQuoteSubscription({ mode, symbol, resolution }),
        [mode, symbol, resolution],
    )
    const depthStream = useMemo(() => resolveDepthStream(mode, symbol), [mode, symbol])

    // 只追踪当前交易对与持仓相关 symbol，限制 mark price 状态规模。
    const activeSymbols = useMemo(() => {
        const next = new Set()
        if (symbol) next.add(symbol)
        ;(marklist || []).forEach((item) => {
            if (item) next.add(item)
        })
        return Array.from(next)
    }, [marklist, symbol])

    // 当 symbol、模式或步距上下文变化时，清掉旧的深度数据。
    const resetOrderBook = useCallback(() => {
        setOrderBookEntry({ data: null, forMode: mode })
    }, [mode])

    // 处理行情推送，并同步维护 market 和 mark price 状态。
    const handleQuoteData = useCallback(
        (data) => {
            if (!data || !quoteSubscription) return

            const subscriptionKey = quoteSubscriptionStorageKey(quoteSubscription)
            if (
                subscriptionKey &&
                data.symbol != null &&
                !isQuoteMessageForSubscriptionKey(String(data.symbol), subscriptionKey)
            ) {
                return
            }

            const hasQuoteFields =
                hasValue(data.close) || hasValue(data.change) || hasValue(data.change_prec)
            if (!hasQuoteFields) return
            // 防止0的情况
            if (Number(data.close) === 0) return
            const nextMarket = normalizeQuoteData(data, quoteSubscription, mode)
            setMarket(nextMarket)
            if (subscriptionKey) {
                quoteSnapshotByKeyRef.current.set(subscriptionKey, nextMarket)
            }
            if (data?.mark_prices && typeof data.mark_prices === 'object') {
                const isActiveSymbol = createSymbolMatcher(activeSymbols)
                setMarkPricesMap((prev) => {
                    const next = { ...prev }
                    let changed = false

                    Object.keys(data.mark_prices).forEach((key) => {
                        if (!isActiveSymbol(key)) return
                        const value = data.mark_prices[key]
                        if (next[key] !== value) {
                            next[key] = value
                            changed = true
                        }
                    })

                    return changed ? next : prev
                })
            }
            // 供弹窗实时价格使用
            markPriceStore.setPrices(data.mark_prices)

            // emitter.emit('kline', data)
            // if (mode === 'spot') {
            //     pubSub.publish('RwaRealTime', data)
            // } else {
            //     pubSub.publish('RealTimeData', data)
            // }
        },
        [activeSymbols, mode, quoteSubscription],
    )

    // 暴露给外部，用于设置只接收哪个 step 的订单簿消息；step 变化时清空旧数据避免脏数据残留
    const setOrderBookStepFilter = useCallback(
        (step) => {
            const next = step != null ? String(step) : null
            if (orderBookStepFilterRef.current === next) return
            orderBookStepFilterRef.current = next
            resetOrderBook()
        },
        [resetOrderBook],
    )

    // 把当前选中 step 的最新深度增量透传给容器层。
    const handleDepthData = useCallback(
        (data) => {
            if (!data || data.action !== 'order_book_update') return
            // WS 会同时推多个 step 的消息，只处理与当前选中 step 匹配的那条
            if (
                orderBookStepFilterRef.current != null &&
                String(data.step) !== orderBookStepFilterRef.current
            )
                return

            const nextOrderBook = {
                // 这里仅透传增量消息，完整订单簿同步放在容器层处理。
                asks: data.a || [],
                bids: data.b || [],
                midPrice: data.currentPrice ?? null,
                midPriceSub: data.currentPrice ?? null,
                step: data.step ?? null,
                symbol: data.s ?? null,
                lastUpdateIdStart: data.U ?? null,
                lastUpdateIdEnd: data.u ?? null,
                // raw: data,
            }
            setOrderBookEntry({ data: nextOrderBook, forMode: mode })
        },
        [mode],
    )

    useEffect(() => {
        if (!isFocused) return

        const unsubscribeStatus = tradingSocketService.subscribeStatus(setIsConnected)

        tradingSocketService.connect().catch((error) => {
            setIsConnected(false)
            console.warn('[useTradeRealtimeMarket] connect failed:', error)
        })

        return () => {
            unsubscribeStatus?.()
            tradingSocketService.disconnect(1000, 'Trade page blurred')
            setIsConnected(false)
        }
    }, [isFocused])

    // 记录上一次的订阅目标，用于区分「切换交易对」和「持仓 marklist 变化」
    const prevQuoteSubscriptionRef = useRef(null)

    useEffect(() => {
        if (!isFocused) {
            markPriceStore.reset()
            return
        }

        markPriceStore.setAllowedSymbols(activeSymbols)
    }, [activeSymbols, isFocused])

    useEffect(() => {
        if (!isFocused || !quoteSubscription) {
            setMarket(null)
            setMarkPricesMap({})
            markPriceStore.reset()
            prevQuoteSubscriptionRef.current = null
            return
        }

        // 只有交易对或合约类型真正变化时才清空行情，避免新开仓 marklist 更新导致头部闪烁
        const symbolChanged =
            prevQuoteSubscriptionRef.current?.socketSymbol !== quoteSubscription.socketSymbol ||
            prevQuoteSubscriptionRef.current?.socketType !== quoteSubscription.socketType

        if (symbolChanged) {
            const key = quoteSubscriptionStorageKey(quoteSubscription)
            const cached = key ? quoteSnapshotByKeyRef.current.get(key) : null
            setMarket(cached ?? null)
        }
        prevQuoteSubscriptionRef.current = quoteSubscription

        const unsubscribe = tradeSocketGateway.subscribeQuote(
            {
                symbol: quoteSubscription.socketSymbol,
                socketType: quoteSubscription.socketType,
                resolution: quoteSubscription.resolution,
                marklist,
            },
            handleQuoteData,
        )

        return () => {
            unsubscribe?.()
        }
    }, [handleQuoteData, isFocused, marklist, quoteSubscription])

    useEffect(() => {
        if (!ENABLE_ORDER_BOOK_DEPTH_PUSH) {
            activeDepthStreamRef.current = null
            resetOrderBook()
            return
        }

        if (!depthStream) {
            activeDepthStreamRef.current = null
            resetOrderBook()
            return
        }

        if (!isFocused) return

        if (activeDepthStreamRef.current !== depthStream) {
            activeDepthStreamRef.current = depthStream
            resetOrderBook()
        }

        const unsubscribe = tradeSocketGateway.subscribeDepth(depthStream, handleDepthData)

        return () => {
            unsubscribe?.()
        }
    }, [depthStream, handleDepthData, isFocused, resetOrderBook])

    return {
        market,
        markPricesMap,
        orderBook,
        isConnected,
        quoteSubscription,
        depthStream,
        setOrderBookStepFilter,
    }
}
