import tradingSocketService from './socketservice'

class TradeSocketGateway {
    constructor() {
        this.quoteSubscription = null // { key, message, callbacks }
        this.depthSubscription = null // { stream, message, callbacks }

        tradingSocketService.subscribeStatus((isConnected) => {
            if (!isConnected) return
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

        this.quoteSubscription?.callbacks?.forEach((callback) => callback(data))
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
