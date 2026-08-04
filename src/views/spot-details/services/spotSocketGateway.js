import { normalizeV2MiniTickerArr } from '@/features/market/realtime/miniTickerNormalizer'
import {
    MINI_TICKER_ARR_STREAM,
    normalizeV2BookTicker,
    normalizeV2Kline,
} from '@/features/trade/shared/services/contractV2SocketGateway'
import spotSocketService from './spotSocketService'

/**
 * MSX 现货 socket 订阅网关：以 stream（如 "MSX@ticker" / "MSX@kline_15m"）为单位
 * 做引用计数订阅，连接恢复后自动重订阅，消息按 stream 分发到对应回调。
 *
 * 支持的 stream：
 *  - {symbol}@ticker
 *  - {symbol}@kline_{interval}
 *  - {symbol}@book_ticker
 *  - {symbol}@order_book_update
 *  - !miniTicker@arr@3000ms
 */

// 推送消息 action -> stream 后缀（result.s 在 result 里）
const ACTION_STREAM_SUFFIX = {
    ticker: 'ticker',
    order_book_update: 'order_book_update',
    book_ticker: 'book_ticker',
}

function normalizeStreamKey(stream) {
    const raw = String(stream || '')
    const at = raw.indexOf('@')
    if (at === -1) return raw.toUpperCase()
    const symbol = raw.slice(0, at).toUpperCase()
    const suffix = raw.slice(at + 1)
    return `${symbol}@${suffix}`
}

function normalizeSpotSymbol(symbol) {
    return String(symbol || '')
        .replace(/\.M$/i, '')
        .toUpperCase()
}

function isMiniTickerMessage(data) {
    if (!data || typeof data !== 'object') return false
    return data.channel === 'miniTickerArr' || String(data.stream || '').includes('miniTicker')
}

function resolveStreamKeyFromMessage(data) {
    if (!data || typeof data !== 'object') return null

    if (data.stream) return normalizeStreamKey(data.stream)

    if (data.channel === 'kline' && data.data?.symbol && data.data?.interval) {
        return normalizeStreamKey(`${data.data.symbol}@kline_${data.data.interval}`)
    }
    if (data.channel === 'ticker' && data.data?.symbol) {
        return normalizeStreamKey(`${data.data.symbol}@ticker`)
    }
    // kline 若走 action/result（带 interval / i）
    if (data.action === 'kline' && data.result?.s) {
        const interval = data.result.i ?? data.result.interval
        if (interval) {
            return normalizeStreamKey(`${data.result.s}@kline_${interval}`)
        }
    }

    const action = data?.action
    const suffix = ACTION_STREAM_SUFFIX[action]
    const symbol = data?.result?.s
    if (suffix && symbol) {
        return normalizeStreamKey(`${symbol}@${suffix}`)
    }

    return null
}

class SpotSocketGateway {
    constructor() {
        this.streamListeners = new Map() // key -> { streamRaw, listeners:Set<cb> }
        this.initialized = false
    }

    ensureInitialized() {
        if (this.initialized) return
        this.initialized = true

        spotSocketService.subscribeMessage((data) => this.handleMessage(data))
        spotSocketService.subscribeStatus((connected) => {
            if (connected) this.resubscribeAll()
        })
    }

    handleMessage(data) {
        if (isMiniTickerMessage(data)) {
            const entry = this.streamListeners.get(MINI_TICKER_ARR_STREAM)
            if (!entry || entry.listeners.size === 0) return
            entry.listeners.forEach((listener) => {
                try {
                    listener(data)
                } catch (_) {}
            })
            return
        }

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
        spotSocketService.send({ action: 'subscribe', streams })
    }

    subscribeStream(stream, callback) {
        if (!stream || typeof callback !== 'function') return () => {}

        this.ensureInitialized()

        const key =
            stream === MINI_TICKER_ARR_STREAM ? MINI_TICKER_ARR_STREAM : normalizeStreamKey(stream)
        let entry = this.streamListeners.get(key)
        const isNewStream = !entry || entry.listeners.size === 0

        if (!entry) {
            entry = { streamRaw: stream, listeners: new Set() }
            this.streamListeners.set(key, entry)
        }
        entry.listeners.add(callback)

        spotSocketService.connect().catch(() => {})

        if (isNewStream) {
            spotSocketService.send({ action: 'subscribe', streams: [entry.streamRaw] })
        }

        return () => this.unsubscribeStream(key, callback)
    }

    unsubscribeStream(key, callback) {
        const entry = this.streamListeners.get(key)
        if (!entry) return

        entry.listeners.delete(callback)
        if (entry.listeners.size === 0) {
            this.streamListeners.delete(key)
            spotSocketService.send({ action: 'unsubscribe', streams: [entry.streamRaw] })
        }
    }

    /** 行情列表现货 miniTicker（归一化后数组回调） */
    subscribeMiniTickerArr(callback) {
        if (typeof callback !== 'function') return () => {}
        return this.subscribeStream(MINI_TICKER_ARR_STREAM, (msg) => {
            const normalized = normalizeV2MiniTickerArr(msg)
            if (normalized.length) callback(normalized)
        })
    }

    subscribeKline(symbol, interval, callback) {
        const apiSymbol = normalizeSpotSymbol(symbol)
        if (!apiSymbol || !interval || typeof callback !== 'function') return () => {}

        return this.subscribeStream(`${apiSymbol}@kline_${interval}`, (msg) => {
            const fromData = normalizeV2Kline(msg)
            if (fromData) {
                callback(fromData)
                return
            }
            // 兼容 action/result 形态
            const r = msg?.result
            if (!r) return
            const normalized = {
                symbol: r.s ?? r.symbol,
                interval: r.i ?? r.interval ?? interval,
                time: r.t ?? r.T,
                open: r.o,
                high: r.h,
                low: r.l,
                close: r.c,
                volume: r.v,
                isClosed: Boolean(r.x ?? r.isClosed),
            }
            if (normalized.open == null || normalized.close == null) return
            callback(normalized)
        })
    }

    subscribeBookTicker(symbol, callback) {
        const apiSymbol = normalizeSpotSymbol(symbol)
        if (!apiSymbol || typeof callback !== 'function') return () => {}

        return this.subscribeStream(`${apiSymbol}@book_ticker`, (msg) => {
            const normalized = normalizeV2BookTicker(msg)
            if (normalized) callback(normalized)
        })
    }
}

const spotSocketGateway = new SpotSocketGateway()

export default spotSocketGateway
