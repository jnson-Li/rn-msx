import { normalizeV2MiniTickerArr } from '@/features/market/realtime/miniTickerNormalizer'
import { normalizeOpenStatus } from '@/features/opening-countdown/openingFields'

import contractV2SocketService from './contractV2SocketService'

/**
 * 合约 WS v2 订阅网关：以 stream 为单位做引用计数订阅，连接恢复后自动重订阅，
 * 消息按 stream 分发并归一化成与老链路一致的结构，供 useTradeRealtimeMarket 直接消费。
 *
 * 支持的 stream：
 *  - {symbol}@ticker              行情
 *  - {symbol}@kline_{interval}    K 线
 *  - {symbol}@order_book_update   订单簿增量
 *  - {symbol}@book_ticker         最优买一/卖一
 *  - {symbol}@trade               最新成交
 *  - {symbol}@markPrice           标记价（持仓）
 *  - !miniTicker@arr@3000ms       全市场 mini 行情（首页/行情/弹窗）
 */

export const MINI_TICKER_ARR_STREAM = '!miniTicker@arr@3000ms'

// 把 stream 统一成大写 symbol 的 key，规避大小写差异导致的分发丢失。
function normalizeStreamKey(stream) {
    const raw = String(stream || '')
    const at = raw.indexOf('@')
    if (at === -1) return raw.toUpperCase()
    const symbol = raw.slice(0, at).toUpperCase()
    const suffix = raw.slice(at + 1)
    return `${symbol}@${suffix}`
}

// 从一条推送消息反推它属于哪个 stream（部分消息体不带 stream 字段）。
function resolveStreamKeyFromMessage(data) {
    if (!data || typeof data !== 'object') return null

    if (data.stream) return normalizeStreamKey(data.stream)

    if (data.channel === 'kline' && data.data?.symbol && data.data?.interval) {
        return normalizeStreamKey(`${data.data.symbol}@kline_${data.data.interval}`)
    }
    if (data.channel === 'ticker' && data.data?.symbol) {
        return normalizeStreamKey(`${data.data.symbol}@ticker`)
    }
    const tradeSymbol = data.symbol ?? data.data?.symbol
    if (data.channel === 'trade' && tradeSymbol) {
        return normalizeStreamKey(`${tradeSymbol}@trade`)
    }
    if (data.channel === 'markPrice' && data.data?.symbol) {
        return normalizeStreamKey(`${data.data.symbol}@markPrice`)
    }
    if (data.action === 'order_book_update' && data.result?.s) {
        return normalizeStreamKey(`${data.result.s}@order_book_update`)
    }
    if (data.action === 'book_ticker' && data.result?.s) {
        return normalizeStreamKey(`${data.result.s}@book_ticker`)
    }
    if (data.action === 'trade' && data.result?.s) {
        return normalizeStreamKey(`${data.result.s}@trade`)
    }
    if (data.channel === 'miniTickerArr' || String(data.stream || '').includes('miniTicker')) {
        return normalizeStreamKey(MINI_TICKER_ARR_STREAM)
    }

    return null
}

// ---- 归一化：把 v2 消息体转成各业务需要的结构 ----

export function normalizeV2Ticker(message) {
    const d = message?.data
    if (!d) return null
    const openStatus = normalizeOpenStatus(d.open_status ?? d.openStatus)
    const openTimeRaw = d.open_time ?? d.openTime
    const openTimeNum = Number(openTimeRaw)
    return {
        raw: message,
        symbol: d.symbol,
        latestPrice: d.lastPrice,
        markPrice: d.markPrice,
        change: d.priceChange,
        changePercent: d.priceChangePercent,
        high24h: d.high24h,
        low24h: d.low24h,
        volume24h: d.volume24h,
        timestamp: d.timestamp ?? message?.timestamp ?? null,
        openStatus,
        open_status: openStatus,
        openTime: Number.isFinite(openTimeNum) && openTimeNum > 0 ? openTimeNum : undefined,
        open_time: Number.isFinite(openTimeNum) && openTimeNum > 0 ? openTimeNum : undefined,
    }
}

export function normalizeV2Kline(message) {
    const d = message?.data
    if (!d) return null
    return {
        symbol: d.symbol,
        interval: d.interval,
        time: d.t,
        open: d.o,
        high: d.h,
        low: d.l,
        close: d.c,
        volume: d.v,
        isClosed: Boolean(d.isClosed),
    }
}

export function normalizeV2OrderBook(message) {
    const r = message?.result
    if (!r) return null
    return {
        asks: r.a || [],
        bids: r.b || [],
        midPrice: null,
        midPriceSub: null,
        step: null,
        symbol: r.s ?? null,
        lastUpdateIdStart: r.U ?? null,
        lastUpdateIdEnd: r.u ?? null,
        timestamp: r.t ?? null,
    }
}

export function normalizeV2BookTicker(message) {
    const r = message?.result
    if (!r) return null
    return {
        symbol: r.s ?? null,
        bid: r.b ?? null,
        bidQty: r.B ?? null,
        ask: r.a ?? null,
        askQty: r.A ?? null,
        updateId: r.u ?? null,
        timestamp: r.t ?? null,
    }
}

export function normalizeV2MarkPrice(message) {
    const d = message?.data
    if (!d) return null
    return {
        symbol: d.symbol,
        markPrice: d.markPrice,
    }
}

class ContractV2SocketGateway {
    constructor() {
        this.streamListeners = new Map() // key -> { streamRaw, listeners:Set<cb> }
        this.initialized = false
    }

    ensureInitialized() {
        if (this.initialized) return
        this.initialized = true

        contractV2SocketService.subscribeMessage((data) => this.handleMessage(data))
        contractV2SocketService.subscribeStatus((connected) => {
            if (connected) this.resubscribeAll()
        })
    }

    handleMessage(data) {
        const key = resolveStreamKeyFromMessage(data)
        if (!key) return

        const entry = this.streamListeners.get(key)
        if (!entry || entry.listeners.size === 0) return

        entry.listeners.forEach((listener) => {
            try {
                listener(data)
            } catch (_) {}
        })
    }

    resubscribeAll() {
        const streams = Array.from(this.streamListeners.values()).map((entry) => entry.streamRaw)
        if (streams.length === 0) return
        contractV2SocketService.send({ action: 'subscribe', streams })
    }

    // 通用：订阅一个 stream，回调收到原始消息。返回退订函数。
    subscribeStream(stream, callback) {
        if (!stream || typeof callback !== 'function') return () => {}

        this.ensureInitialized()

        const key = normalizeStreamKey(stream)
        let entry = this.streamListeners.get(key)
        const isNewStream = !entry || entry.listeners.size === 0

        if (!entry) {
            entry = { streamRaw: stream, listeners: new Set() }
            this.streamListeners.set(key, entry)
        }
        entry.listeners.add(callback)

        contractV2SocketService.connect().catch(() => {})

        // 已连接时每次补发 subscribe，避免前一页 blur 退订发生在本页订阅之后
        if (isNewStream || contractV2SocketService.getConnectionStatus()) {
            contractV2SocketService.send({ action: 'subscribe', streams: [stream] })
        }

        return () => this.unsubscribeStream(key, callback)
    }

    unsubscribeStream(key, callback) {
        const entry = this.streamListeners.get(key)
        if (!entry) return

        entry.listeners.delete(callback)
        if (entry.listeners.size === 0) {
            this.streamListeners.delete(key)
            contractV2SocketService.send({ action: 'unsubscribe', streams: [entry.streamRaw] })
        }
    }

    // ---- 类型化订阅：交付归一化后的数据 ----

    subscribeTicker(symbol, callback) {
        return this.subscribeStream(`${symbol}@ticker`, (msg) => {
            const normalized = normalizeV2Ticker(msg)
            if (normalized) callback(normalized)
        })
    }

    subscribeKline(symbol, interval, callback) {
        return this.subscribeStream(`${symbol}@kline_${interval}`, (msg) => {
            const normalized = normalizeV2Kline(msg)
            if (normalized) callback(normalized)
        })
    }

    subscribeOrderBook(symbol, callback) {
        return this.subscribeStream(`${symbol}@order_book_update`, (msg) => {
            const normalized = normalizeV2OrderBook(msg)
            if (normalized) callback(normalized)
        })
    }

    subscribeBookTicker(symbol, callback) {
        return this.subscribeStream(`${symbol}@book_ticker`, (msg) => {
            const normalized = normalizeV2BookTicker(msg)
            if (normalized) callback(normalized)
        })
    }

    subscribeTrade(symbol, callback) {
        if (!symbol || typeof callback !== 'function') return () => {}
        const apiSymbol = String(symbol).replace(/\.M$/i, '').toUpperCase()
        return this.subscribeStream(`${apiSymbol}@trade`, callback)
    }

    subscribeStatus(callback) {
        this.ensureInitialized()
        return contractV2SocketService.subscribeStatus(callback)
    }

    subscribeMarkPrice(symbol, callback) {
        if (!symbol || typeof callback !== 'function') return () => {}
        // v2 futures 的 symbol 不带 .M 后缀，统一归一化后再订阅，避免 XAGUSDT.M 导致流不匹配。
        const apiSymbol = String(symbol).replace(/\.M$/i, '').toUpperCase()
        return this.subscribeStream(`${apiSymbol}@markPrice`, (msg) => {
            const normalized = normalizeV2MarkPrice(msg)
            if (normalized) callback(normalized)
        })
    }

    subscribeMiniTickerArr(callback) {
        return this.subscribeStream(MINI_TICKER_ARR_STREAM, (msg) => {
            const normalized = normalizeV2MiniTickerArr(msg)
            if (normalized.length) callback(normalized)
        })
    }
}

const contractV2SocketGateway = new ContractV2SocketGateway()

export default contractV2SocketGateway
