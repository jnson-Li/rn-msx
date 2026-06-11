import tradingSocketService from './socketservice'

/**
 * 服务端推送里的 symbol 字段须与当前订阅 key（socketType_symbol_resolution）对应，
 * 否则切换 tab 后迟到消息会把旧行情贴到新标的上（串币）。
 * 逻辑对齐 K 线与详情页对 message.symbol 的解析方式。
 */
export function isQuoteMessageForSubscriptionKey(messageSymbol, subscriptionKey) {
    const msg = String(messageSymbol || '')
    const key = String(subscriptionKey || '')

    if (!msg || !key) return false

    if (msg === key || msg.includes(key)) return true

    const firstUnderscore = key.indexOf('_')
    const lastUnderscore = key.lastIndexOf('_')
    if (firstUnderscore === -1 || lastUnderscore <= firstUnderscore) return false

    const symPart = key.slice(firstUnderscore + 1, lastUnderscore)
    const normalizeSymbol = (value) =>
        String(value || '')
            .replace(/\.M$/i, '')
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '')

    const msgNorm = normalizeSymbol(msg)
    const symNorm = normalizeSymbol(symPart)

    if (msgNorm && symNorm && msgNorm === symNorm) return true

    return msg.includes(`_${symPart}_`) || msg.includes(`:${symPart}:`)
}

class TradeSocketGateway {
    constructor() {
        this.quoteSubscription = null // { key, message, callbacks }
        this.depthSubscription = null // { stream, message, callbacks }
        this.wasConnected = false

        tradingSocketService.subscribeStatus((isConnected) => {
            const shouldResubscribe = isConnected && !this.wasConnected
            this.wasConnected = isConnected
            if (!shouldResubscribe) return
            this.resubscribeAll()
        })

        tradingSocketService.subscribeMessage((data) => {
            this.handleMessage(data)
        })
    }

    handleMessage(data) {
        if (data?.action === 'order_book_update') {
            const subscription = this.depthSubscription
            if (!subscription) return

            // 不匹配则丢弃，避免旧品种的 asks/bids 被 merge 进新品种的订单簿。
            if (data.s != null && subscription.stream) {
                const streamSymbol = subscription.stream.split('@')[0]
                if (data.s !== streamSymbol) return
            }

            subscription.callbacks.forEach((callback) => callback(data))
            return
        }

        const quoteSub = this.quoteSubscription
        if (!quoteSub) return

        const looksLikeQuoteTicker =
            data?.close != null ||
            data?.change != null ||
            data?.change_prec != null ||
            (data?.mark_prices != null && typeof data.mark_prices === 'object')

        if (looksLikeQuoteTicker && quoteSub.key) {
            const msgSym = data?.symbol != null ? String(data.symbol) : ''
            if (msgSym && !isQuoteMessageForSubscriptionKey(msgSym, quoteSub.key)) {
                return
            }
        }

        quoteSub.callbacks.forEach((callback) => callback(data))
    }

    subscribeQuote({ symbol, socketType, resolution, marklist = [] }, callback) {
        if (!symbol || socketType == null || !resolution) return () => {}

        const subscriptionKey = `${socketType}_${symbol}_${resolution}`
        const message = {
            action: 'subscribe',
            symbol: subscriptionKey,
            marklist,
        }

        if (this.quoteSubscription?.key === subscriptionKey) {
            this.quoteSubscription.callbacks.add(callback)
            return () => this.unsubscribeQuote(callback)
        }

        if (this.quoteSubscription?.key && this.quoteSubscription.key !== subscriptionKey) {
            this.send({
                action: 'unsubscribe',
                symbol: this.quoteSubscription.key,
            })
        }

        this.quoteSubscription = {
            key: subscriptionKey,
            message,
            callbacks: new Set([callback]),
        }

        if (tradingSocketService.getConnectionStatus()) {
            tradingSocketService.send(message)
        }

        return () => this.unsubscribeQuote(callback)
    }

    subscribeDepth(stream, callback) {
        if (!stream) return () => {}

        const message = {
            action: 'subscribe',
            streams: [stream],
        }

        if (this.depthSubscription?.stream === stream) {
            this.depthSubscription.callbacks.add(callback)
            return () => this.unsubscribeDepth(callback)
        }

        if (this.depthSubscription?.stream && this.depthSubscription.stream !== stream) {
            this.send({
                action: 'unsubscribe',
                streams: [this.depthSubscription.stream],
            })
        }

        this.depthSubscription = {
            stream,
            message,
            callbacks: new Set([callback]),
        }

        if (tradingSocketService.getConnectionStatus()) {
            tradingSocketService.send(message)
        }

        return () => this.unsubscribeDepth(callback)
    }

    unsubscribeQuote(callback) {
        if (!this.quoteSubscription) return

        this.quoteSubscription.callbacks.delete(callback)

        if (this.quoteSubscription.callbacks.size === 0) {
            this.send({
                action: 'unsubscribe',
                symbol: this.quoteSubscription.key,
            })
            this.quoteSubscription = null
        }
    }

    unsubscribeDepth(callback) {
        if (!this.depthSubscription) return

        this.depthSubscription.callbacks.delete(callback)

        if (this.depthSubscription.callbacks.size === 0) {
            this.send({
                action: 'unsubscribe',
                streams: [this.depthSubscription.stream],
            })
            this.depthSubscription = null
        }
    }

    resubscribeAll() {
        if (this.quoteSubscription?.message) {
            tradingSocketService.send(this.quoteSubscription.message)
        }

        if (this.depthSubscription?.message) {
            tradingSocketService.send(this.depthSubscription.message)
        }
    }

    send(message) {
        if (!tradingSocketService.getConnectionStatus()) return false
        return tradingSocketService.send(message)
    }
}

const tradeSocketGateway = new TradeSocketGateway()

export default tradeSocketGateway
