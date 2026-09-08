import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { markPriceStore } from '@/features/trade/contract/utils/markPriceStore'
import { emitter } from '@/utils/bus'
import tradingSocketService from '@/features/trade/shared/services/socketservice'
import tradeSocketGateway, {
    isQuoteMessageForSubscriptionKey,
} from '@/features/trade/shared/services/tradeSocketGateway'
import contractV2SocketService from '@/features/trade/shared/services/contractV2SocketService'
import contractV2SocketGateway from '@/features/trade/shared/services/contractV2SocketGateway'
import { lookupWhitelistConfig } from '@/features/trade/shared/utils/contractV2Whitelist'
import { DEDICATED_TRADE_TICKER_SOURCE } from '@/features/opening-countdown/tradeTickerSources'
import {
    OPEN_STATUS_NOT_OPENED,
    OPEN_STATUS_OPENED,
    normalizeOpenStatus,
} from '@/features/opening-countdown/openingFields'

const ORDER_BOOK_MAX_LEVELS = 30
const EMPTY_MARK_PRICE_SYMBOLS = []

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
    const openStatus = normalizeOpenStatus(data?.open_status ?? data?.openStatus)
    const openTimeRaw = data?.open_time ?? data?.openTime
    const openTimeNum = Number(openTimeRaw)
    return {
        raw: data,
        latestPrice: data.close,
        change: data.change,
        changePercent: data.change_prec,
        symbol: subscription?.socketSymbol,
        mode,
        openStatus,
        open_status: openStatus,
        openTime: Number.isFinite(openTimeNum) && openTimeNum > 0 ? openTimeNum : undefined,
        open_time: Number.isFinite(openTimeNum) && openTimeNum > 0 ? openTimeNum : undefined,
        _source: DEDICATED_TRADE_TICKER_SOURCE.TRADE_QUOTE,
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

// 向交易实时上下文提供行情数据和轻量订单簿增量数据。
export function useTradeRealtimeMarket({ mode, symbol, marklist = [], enabled = true }) {
    // 当前订单簿 step 过滤值，由外部调用 setOrderBookStepFilter 设置
    const orderBookStepFilterRef = useRef(null)
    const active = enabled
    const period = useSelector((state) => state.user.period)
    const resolution = normalizeResolution(period)

    // 合约 WS v2 白名单：合约模式（非现货）且命中白名单的 symbol 走 v2
    const contractV2ConfigBySymbol = useSelector((state) => state.contractWsV2.configBySymbol)
    const isV2 = useMemo(
        () =>
            mode !== 'spot' &&
            mode !== 'cryptoSpot' &&
            !!lookupWhitelistConfig(contractV2ConfigBySymbol, symbol),
        [mode, contractV2ConfigBySymbol, symbol],
    )
    // 最近一次 book_ticker（最优买一/卖一）
    const bookTickerRef = useRef(null)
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

    // 标记价统一使用 v2 @markPrice，与行情/深度的 v1/v2 选择无关。
    // 用稳定字符串做 key，避免持仓轮询产生的新数组引用导致反复退订/重订。
    const markPriceSymbolsKey = useMemo(() => {
        if (mode === 'spot' || mode === 'cryptoSpot') {
            return Array.from(new Set((marklist || []).filter(Boolean)))
                .sort()
                .join(',')
        }
        return Array.from(new Set([symbol, ...(marklist || [])].filter(Boolean)))
            .sort()
            .join(',')
    }, [mode, symbol, marklist])

    const markPriceSymbols = useMemo(
        () => (markPriceSymbolsKey ? markPriceSymbolsKey.split(',') : EMPTY_MARK_PRICE_SYMBOLS),
        [markPriceSymbolsKey],
    )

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

            const openStatus = normalizeOpenStatus(data?.open_status ?? data?.openStatus)
            const hasOpeningFields =
                openStatus === OPEN_STATUS_OPENED || openStatus === OPEN_STATUS_NOT_OPENED

            const hasQuoteFields =
                hasValue(data.close) || hasValue(data.change) || hasValue(data.change_prec)
            if (!hasQuoteFields && !hasOpeningFields) return
            // 无开盘字段时仍过滤 close=0；有开盘字段时放行（推什么展示什么）
            if (!hasOpeningFields && Number(data.close) === 0) return
            const nextMarket = normalizeQuoteData(data, quoteSubscription, mode)
            setMarket(nextMarket)
            if (subscriptionKey) {
                quoteSnapshotByKeyRef.current.set(subscriptionKey, nextMarket)
            }
            emitter.emit('kline', data)
            // if (mode === 'spot') {
            //     pubSub.publish('RwaRealTime', data)
            // } else {
            //     pubSub.publish('RealTimeData', data)
            // }
        },
        [mode, quoteSubscription],
    )

    // v2 行情：把 ticker 归一化结果写入 market，并用 ticker.latestPrice 更新当前 symbol 标记价
    const handleV2Ticker = useCallback(
        (ticker) => {
            if (!ticker || !quoteSubscription) return

            const tickerSymbol = ticker.symbol ?? quoteSubscription.socketSymbol

            // 标记价更新：顶栏/持仓/盘口都拿最新标记价
            // if (tickerSymbol != null && hasValue(ticker.latestPrice)) {
            //     setMarkPricesMap((prev) => {
            //         if (prev[tickerSymbol] === ticker.latestPrice) return prev
            //         return { ...prev, [tickerSymbol]: ticker.latestPrice }
            //     })
            //     markPriceStore.setPrice(tickerSymbol, ticker.latestPrice)
            // }

            // 直接展示 latestPrice 与 priceChangePercent，不做过滤/兜底
            const nextMarket = {
                raw: ticker.raw,
                latestPrice: ticker.latestPrice,
                change: ticker.change,
                changePercent: ticker.changePercent,
                symbol: tickerSymbol,
                mode,
                markPrice: ticker.markPrice,
                openStatus: ticker.openStatus,
                open_status: ticker.open_status ?? ticker.openStatus,
                openTime: ticker.openTime,
                open_time: ticker.open_time ?? ticker.openTime,
                _source: DEDICATED_TRADE_TICKER_SOURCE.CONTRACT_V2_TICKER,
            }
            setMarket(nextMarket)

            const subscriptionKey = quoteSubscriptionStorageKey(quoteSubscription)
            if (subscriptionKey) {
                quoteSnapshotByKeyRef.current.set(subscriptionKey, nextMarket)
            }
        },
        [mode, quoteSubscription],
    )

    // v2 标记价：来自每个 symbol 的 @markPrice 流，与行情/深度 v1/v2 选择无关。
    const handleV2MarkPrice = useCallback(
        (mp) => {
            if (!mp || mp.symbol == null || mp.markPrice == null) return
            const rawSymbol = String(mp.symbol)
            const normalizedMpSymbol = normalizeSymbol(rawSymbol)
            if (!normalizedMpSymbol) return

            setMarkPricesMap((prev) => {
                const next = { ...prev }
                let changed = false
                const add = (key, value) => {
                    if (!key) return
                    if (next[key] !== value) {
                        next[key] = value
                        changed = true
                    }
                }

                // 同时写入 v2 原始 symbol、规范化 key，以及与该 key 匹配的所有活跃 symbol
                //（如 XAGUSDT.M），保证展示层用 position.symbol 直接取也能命中。
                add(rawSymbol, mp.markPrice)
                add(normalizedMpSymbol, mp.markPrice)
                markPriceSymbols.forEach((activeSymbol) => {
                    if (normalizeSymbol(activeSymbol) === normalizedMpSymbol) {
                        add(activeSymbol, mp.markPrice)
                    }
                })

                return changed ? next : prev
            })
            markPriceStore.setPrice(rawSymbol, mp.markPrice)
        },
        [markPriceSymbols],
    )

    // v2 最优买一/卖一：仅缓存，供订单簿增量补中间价
    const handleV2BookTicker = useCallback((bookTicker) => {
        if (!bookTicker) return
        bookTickerRef.current = { ask: bookTicker.ask, bid: bookTicker.bid }
    }, [])

    // v2 订单簿增量：只推档位。中间价由展示层用 ticker 的 markPrice / lastPrice 覆盖。
    const handleV2OrderBook = useCallback(
        (orderBookPatch) => {
            if (!orderBookPatch) return
            const nextOrderBook = {
                asks: orderBookPatch.asks || [],
                bids: orderBookPatch.bids || [],
                midPrice: null,
                midPriceSub: null,
                step: null,
                symbol: orderBookPatch.symbol ?? null,
                lastUpdateIdStart: orderBookPatch.lastUpdateIdStart ?? null,
                lastUpdateIdEnd: orderBookPatch.lastUpdateIdEnd ?? null,
            }
            setOrderBookEntry({ data: nextOrderBook, forMode: mode })
        },
        [mode],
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
                midPriceSub: data.markPrice ?? null,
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
        if (!active) return

        const socketService = isV2 ? contractV2SocketService : tradingSocketService

        const unsubscribeStatus = socketService.subscribeStatus(setIsConnected)

        socketService.connect().catch((error) => {
            setIsConnected(false)
            console.warn('[useTradeRealtimeMarket] connect failed:', error)
        })

        return () => {
            unsubscribeStatus?.()
            // v2 为共享连接：首页 miniTicker、交易页 ticker/订单簿共用 contractV2SocketService。
            // 交易页失活时只退订 stream，不能 disconnect，否则首页/行情列表价格会断。
            if (!isV2) {
                socketService.disconnect(1000, 'Trade realtime inactive')
            }
            setIsConnected(false)
        }
    }, [active, isV2])

    // 记录上一次的订阅目标，用于区分「切换交易对」和「持仓 marklist 变化」
    const prevQuoteSubscriptionRef = useRef(null)

    useEffect(() => {
        if (!active) {
            markPriceStore.reset()
            return
        }

        markPriceStore.setAllowedSymbols(markPriceSymbols)
    }, [markPriceSymbols, active])

    useEffect(() => {
        if (!active || !quoteSubscription) {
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

        if (isV2) {
            // v2：行情只订当前 symbol 的 @ticker
            const unsubscribeTicker = contractV2SocketGateway.subscribeTicker(
                quoteSubscription.socketSymbol,
                handleV2Ticker,
            )
            return () => {
                unsubscribeTicker?.()
            }
        }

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
    }, [
        handleQuoteData,
        handleV2Ticker,
        handleV2MarkPrice,
        isV2,
        active,
        markPriceSymbols,
        quoteSubscription,
    ])

    // 标记价统一使用 v2 @markPrice，独立于行情和深度的 v1/v2 选择。
    useEffect(() => {
        if (!active || !markPriceSymbols.length) return

        const markPriceUnsubs = markPriceSymbols
            .filter(Boolean)
            .map((markSymbol) =>
                contractV2SocketGateway.subscribeMarkPrice(markSymbol, handleV2MarkPrice),
            )

        return () => {
            markPriceUnsubs.forEach((unsub) => unsub?.())
        }
    }, [active, handleV2MarkPrice, markPriceSymbols])

    useEffect(() => {
        if (!ENABLE_ORDER_BOOK_DEPTH_PUSH) {
            activeDepthStreamRef.current = null
            resetOrderBook()
            return
        }

        if (!active) return

        if (isV2) {
            // v2：订单簿走 @order_book_update，并订 @book_ticker 补中间价
            if (!symbol) {
                activeDepthStreamRef.current = null
                resetOrderBook()
                return
            }

            const v2StreamKey = `v2:${symbol}`
            if (activeDepthStreamRef.current !== v2StreamKey) {
                activeDepthStreamRef.current = v2StreamKey
                bookTickerRef.current = null
                resetOrderBook()
            }

            const unsubscribeBookTicker = contractV2SocketGateway.subscribeBookTicker(
                symbol,
                handleV2BookTicker,
            )
            const unsubscribeOrderBook = contractV2SocketGateway.subscribeOrderBook(
                symbol,
                handleV2OrderBook,
            )

            return () => {
                unsubscribeBookTicker?.()
                unsubscribeOrderBook?.()
            }
        }

        if (!depthStream) {
            activeDepthStreamRef.current = null
            resetOrderBook()
            return
        }

        if (activeDepthStreamRef.current !== depthStream) {
            activeDepthStreamRef.current = depthStream
            resetOrderBook()
        }

        const unsubscribe = tradeSocketGateway.subscribeDepth(depthStream, handleDepthData)

        return () => {
            unsubscribe?.()
        }
    }, [
        isV2,
        symbol,
        depthStream,
        handleDepthData,
        handleV2OrderBook,
        handleV2BookTicker,
        active,
        resetOrderBook,
    ])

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
