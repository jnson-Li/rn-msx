import { AppState } from 'react-native'

class SocketService {
    constructor() {
        this.ws = null
        this.isConnected = false
        this.isConnecting = false
        this.manuallyClosed = false
        this.pendingConnectPromise = null
        this.quoteSubscription = null // { key, marklist, callbacks }
        this.depthSubscription = null // { stream, callbacks }
        this.reconnectTimer = null
        this.reconnectAttempts = 0
        this.maxReconnectAttempts = 5
        this.reconnectInterval = 10000
        this.url = `${process.env.EXPO_PUBLIC_WEBSOKET_PATH}/api/v1/ws/kline?t=0`
        this._prevAppState = AppState.currentState
        this._setupAppStateListener()
    }

    _setupAppStateListener() {
        AppState.addEventListener('change', (nextState) => {
            const prev = this._prevAppState
            this._prevAppState = nextState

            if (nextState === 'background' || nextState === 'inactive') {
                console.log('[TradingWebSocket] app backgrounded, closing connection')
                this.manuallyClosed = true
                this.clearReconnectTimer()
                this.reconnectAttempts = 0
                this.isConnecting = false
                this.pendingConnectPromise = null
                if (this.ws) {
                    this.ws.close(1000, 'App backgrounded')
                    this.ws = null
                }
                this.isConnected = false
            } else if (nextState === 'active' && prev !== 'active') {
                console.log('[TradingWebSocket] app foregrounded, reconnecting')
                this.manuallyClosed = false
                this.reconnectAttempts = 0
                this.connect().catch((error) => {
                    console.error('[TradingWebSocket] foreground reconnect failed', error)
                })
            }
        })
    }

    getReadyStateLabel() {
        const state = this.ws?.readyState

        switch (state) {
            case WebSocket.CONNECTING:
                return 'CONNECTING'
            case WebSocket.OPEN:
                return 'OPEN'
            case WebSocket.CLOSING:
                return 'CLOSING'
            case WebSocket.CLOSED:
                return 'CLOSED'
            default:
                return 'UNINITIALIZED'
        }
    }

    clearReconnectTimer() {
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer)
            this.reconnectTimer = null
        }
    }

    connect() {
        if (this.ws) {
            const state = this.ws.readyState
            if (state === WebSocket.OPEN) {
                return Promise.resolve()
            }

            if (state === WebSocket.CONNECTING && this.pendingConnectPromise) {
                return this.pendingConnectPromise
            }
        }

        if (this.pendingConnectPromise) {
            return this.pendingConnectPromise
        }

        this.manuallyClosed = false
        this.clearReconnectTimer()
        this.isConnecting = true

        this.pendingConnectPromise = new Promise((resolve, reject) => {
            let settled = false

            try {
                const ws = new WebSocket(this.url)
                this.ws = ws

                ws.onopen = () => {
                    settled = true
                    this.isConnected = true
                    this.isConnecting = false
                    this.reconnectAttempts = 0
                    this.pendingConnectPromise = null

                    console.log('[TradingWebSocket] connected', {
                        url: this.url,
                        readyState: this.getReadyStateLabel(),
                    })

                    this.resubscribeAll()
                    resolve()
                }

                ws.onmessage = (event) => {
                    try {
                        const data = JSON.parse(event.data)
                        this.handleMessage(data)
                    } catch (error) {
                        console.error('[TradingWebSocket] message parse failed', error)
                    }
                }

                ws.onerror = (event) => {
                    console.error('[TradingWebSocket] error event', {
                        url: this.url,
                        readyState: this.getReadyStateLabel(),
                        message: event?.message ?? null,
                        isTrusted: event?.isTrusted ?? null,
                    })

                    this.isConnected = false

                    if (!settled) {
                        settled = true
                        this.isConnecting = false
                        this.pendingConnectPromise = null
                        reject(event)
                    }
                }

                ws.onclose = (event) => {
                    const wasActiveSocket = this.ws === ws

                    if (wasActiveSocket) {
                        this.ws = null
                    }

                    this.isConnected = false
                    this.isConnecting = false
                    this.pendingConnectPromise = null

                    console.warn('[TradingWebSocket] closed', {
                        code: event?.code ?? null,
                        reason: event?.reason ?? '',
                        wasClean: event?.wasClean ?? null,
                        manual: this.manuallyClosed,
                        reconnectAttempts: this.reconnectAttempts,
                    })

                    if (!settled) {
                        settled = true
                        reject(event)
                    }

                    if (!this.manuallyClosed) {
                        this.scheduleReconnect()
                    }
                }
            } catch (error) {
                settled = true
                this.isConnected = false
                this.isConnecting = false
                this.pendingConnectPromise = null
                reject(error)
            }
        })

        return this.pendingConnectPromise
    }

    handleMessage(data) {
        if (data?.action === 'order_book_update') {
            this.depthSubscription?.callbacks?.forEach((callback) => {
                try {
                    callback(data)
                } catch (error) {
                    console.error('[TradingWebSocket] depth callback failed', error)
                }
            })
            return
        }

        this.quoteSubscription?.callbacks?.forEach((callback) => {
            try {
                callback(data)
            } catch (error) {
                console.error('[TradingWebSocket] quote callback failed', error)
            }
        })
    }

    subscribe(symbol, sType, resolution, callback, marklist = []) {
        const subscriptionKey = `${sType}_${symbol}_${resolution}`

        if (this.quoteSubscription && this.quoteSubscription.key === subscriptionKey) {
            this.quoteSubscription.callbacks.add(callback)

            if (JSON.stringify(this.quoteSubscription.marklist) !== JSON.stringify(marklist)) {
                this.quoteSubscription.marklist = marklist

                if (this.isConnected) {
                    this.sendQuoteSubscriptionRequest(subscriptionKey, marklist)
                }
            }
        } else {
            if (this.quoteSubscription && this.quoteSubscription.key !== subscriptionKey) {
                this.sendQuoteUnsubscriptionRequest(this.quoteSubscription.key)
            }

            this.quoteSubscription = {
                key: subscriptionKey,
                marklist,
                callbacks: new Set([callback]),
            }

            if (this.isConnected) {
                this.sendQuoteSubscriptionRequest(subscriptionKey, marklist)
            } else {
                this.connect().catch((error) => {
                    console.error('[TradingWebSocket] connect before quote subscribe failed', error)
                })
            }
        }

        return () => this.unsubscribeQuote(callback)
    }

    subscribeDepth(stream, callback) {
        if (!stream) return () => {}

        if (this.depthSubscription && this.depthSubscription.stream === stream) {
            this.depthSubscription.callbacks.add(callback)
        } else {
            if (this.depthSubscription && this.depthSubscription.stream !== stream) {
                this.sendDepthUnsubscriptionRequest(this.depthSubscription.stream)
            }

            this.depthSubscription = {
                stream,
                callbacks: new Set([callback]),
            }

            if (this.isConnected) {
                this.sendDepthSubscriptionRequest(stream)
            } else {
                this.connect().catch((error) => {
                    console.error('[TradingWebSocket] connect before depth subscribe failed', error)
                })
            }
        }

        return () => this.unsubscribeDepth(callback)
    }

    unsubscribeQuote(callback) {
        if (!this.quoteSubscription) return

        const subscriptionKey = this.quoteSubscription.key
        this.quoteSubscription.callbacks.delete(callback)

        if (this.quoteSubscription.callbacks.size === 0) {
            if (this.isConnected) {
                this.sendQuoteUnsubscriptionRequest(subscriptionKey)
            }
            this.quoteSubscription = null
            console.log('[TradingWebSocket] unsubscribed quote', { subscriptionKey })
        }
    }

    unsubscribeDepth(callback) {
        if (!this.depthSubscription) return

        const stream = this.depthSubscription.stream
        this.depthSubscription.callbacks.delete(callback)

        if (this.depthSubscription.callbacks.size === 0) {
            if (this.isConnected) {
                this.sendDepthUnsubscriptionRequest(stream)
            }
            this.depthSubscription = null
            console.log('[TradingWebSocket] unsubscribed depth', { stream })
        }
    }

    sendQuoteSubscriptionRequest(subscriptionKey, marklist) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            const message = {
                action: 'subscribe',
                symbol: subscriptionKey,
                marklist,
            }

            console.log('[TradingWebSocket] send quote subscribe', message)
            this.ws.send(JSON.stringify(message))
            return true
        }

        console.warn('[TradingWebSocket] skip quote subscribe, socket not open', {
            subscriptionKey,
            readyState: this.getReadyStateLabel(),
        })
        return false
    }

    sendQuoteUnsubscriptionRequest(subscriptionKey) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            const message = {
                action: 'unsubscribe',
                symbol: subscriptionKey,
            }

            console.log('[TradingWebSocket] send quote unsubscribe', message)
            this.ws.send(JSON.stringify(message))
            return true
        }

        return false
    }

    sendDepthSubscriptionRequest(stream) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            const message = {
                action: 'subscribe',
                streams: [stream],
            }

            console.log('[TradingWebSocket] send depth subscribe', message)
            this.ws.send(JSON.stringify(message))
            return true
        }

        return false
    }

    sendDepthUnsubscriptionRequest(stream) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            const message = {
                action: 'unsubscribe',
                streams: [stream],
            }

            console.log('[TradingWebSocket] send depth unsubscribe', message)
            this.ws.send(JSON.stringify(message))
            return true
        }

        return false
    }

    resubscribeAll() {
        if (this.quoteSubscription) {
            this.sendQuoteSubscriptionRequest(
                this.quoteSubscription.key,
                this.quoteSubscription.marklist,
            )
        }

        if (this.depthSubscription) {
            this.sendDepthSubscriptionRequest(this.depthSubscription.stream)
        }
    }

    scheduleReconnect() {
        if (this.manuallyClosed || this.reconnectTimer || this.isConnecting) {
            return
        }

        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.error('[TradingWebSocket] max reconnect attempts reached', {
                maxReconnectAttempts: this.maxReconnectAttempts,
            })
            return
        }

        const nextAttempt = this.reconnectAttempts + 1
        const delay = this.reconnectInterval * Math.pow(1.5, this.reconnectAttempts)

        console.log('[TradingWebSocket] schedule reconnect', {
            attempt: nextAttempt,
            maxReconnectAttempts: this.maxReconnectAttempts,
            delay,
        })

        this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null
            this.reconnectAttempts = nextAttempt

            this.connect().catch((error) => {
                console.error('[TradingWebSocket] reconnect failed', {
                    attempt: this.reconnectAttempts,
                    error,
                })
            })
        }, delay)
    }

    disconnect(code = 1000, reason = 'Manual disconnect') {
        this.manuallyClosed = true
        this.clearReconnectTimer()
        this.pendingConnectPromise = null
        this.reconnectAttempts = 0
        this.isConnecting = false

        if (this.ws) {
            console.log('[TradingWebSocket] disconnect', {
                code,
                reason,
                readyState: this.getReadyStateLabel(),
            })
            this.ws.close(code, reason)
            this.ws = null
        }

        this.isConnected = false
        this.quoteSubscription = null
        this.depthSubscription = null
    }

    getConnectionStatus() {
        return this.isConnected
    }
}

const tradingSocketService = new SocketService()

export default tradingSocketService
