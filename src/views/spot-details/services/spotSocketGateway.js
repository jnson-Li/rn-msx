import spotSocketService from './spotSocketService'

/**
 * MSX 现货 socket 订阅网关：以 stream（如 "MSX@ticker" / "MSX@order_book_update"）为单位
 * 做引用计数订阅，连接恢复后自动重订阅，消息按 stream 分发到对应回调。
 */

// 推送消息 action -> stream 后缀
const ACTION_STREAM_SUFFIX = {
    ticker: 'ticker',
    order_book_update: 'order_book_update',
}

class SpotSocketGateway {
    constructor() {
        this.streamListeners = new Map() // stream -> Set<callback>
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
        const action = data?.action
        const suffix = ACTION_STREAM_SUFFIX[action]
        const symbol = data?.result?.s
        if (!suffix || !symbol) return

        const stream = `${symbol}@${suffix}`
        const listeners = this.streamListeners.get(stream)
        if (!listeners || listeners.size === 0) return

        listeners.forEach((listener) => {
            try {
                listener(data)
            } catch (_) {}
        })
    }

    resubscribeAll() {
        const streams = Array.from(this.streamListeners.keys())
        if (streams.length === 0) return
        spotSocketService.send({ action: 'subscribe', streams })
    }

    subscribeStream(stream, callback) {
        if (!stream || typeof callback !== 'function') return () => {}

        this.ensureInitialized()

        let listeners = this.streamListeners.get(stream)
        const isNewStream = !listeners || listeners.size === 0
        if (!listeners) {
            listeners = new Set()
            this.streamListeners.set(stream, listeners)
        }
        listeners.add(callback)

        spotSocketService.connect().catch(() => {})

        if (isNewStream) {
            spotSocketService.send({ action: 'subscribe', streams: [stream] })
        }

        return () => this.unsubscribeStream(stream, callback)
    }

    unsubscribeStream(stream, callback) {
        const listeners = this.streamListeners.get(stream)
        if (!listeners) return

        listeners.delete(callback)
        if (listeners.size === 0) {
            this.streamListeners.delete(stream)
            spotSocketService.send({ action: 'unsubscribe', streams: [stream] })
        }
    }
}

const spotSocketGateway = new SpotSocketGateway()

export default spotSocketGateway
