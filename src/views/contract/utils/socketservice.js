import { AppState } from 'react-native'
import { getActiveKlineWebSocketURL } from '@/api/api-domain-selector'

class SocketService {
    constructor() {
        this.ws = null
        this.isConnected = false
        this.isConnecting = false
        this.manuallyClosed = false
        this.pendingConnectPromise = null
        this.currentSubscription = null // { key, marklist, callbacks }
        this.reconnectTimer = null
        this.reconnectAttempts = 0
        this.maxReconnectAttempts = 5
        this.reconnectInterval = 10000
        this.url = ''
        this._prevAppState = AppState.currentState
        this._setupAppStateListener()
    }

    _setupAppStateListener() {
        AppState.addEventListener('change', (nextState) => {
            const prev = this._prevAppState
            this._prevAppState = nextState

            if (nextState === 'background' || nextState === 'inactive') {
                // 进入后台：立刻关闭连接，禁止在后台发起无效重连，重置计数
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
                // 回到前台：重置状态并重新连接
                console.log('[TradingWebSocket] app foregrounded, reconnecting')
                this.manuallyClosed = false
                this.reconnectAttempts = 0
                this.connect().catch((error) => {
                    console.error('[TradingWebSocket] foreground reconnect failed', error)
                })
            }
        })
    }

    static PAGE_SIZE = 600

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

    async resolveSocketUrl() {
        this.url = await getActiveKlineWebSocketURL(this.reconnectAttempts)
        return this.url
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

        this.pendingConnectPromise = this.resolveSocketUrl()
            .then(
                (socketUrl) =>
                    new Promise((resolve, reject) => {
                        let settled = false

                        try {
                            const ws = new WebSocket(socketUrl)
                            this.ws = ws

                            ws.onopen = () => {
                                settled = true
                                this.isConnected = true
                                this.isConnecting = false
                                this.reconnectAttempts = 0
                                this.pendingConnectPromise = null

                                console.log('[TradingWebSocket] connected', {
                                    url: socketUrl,
                                    readyState: this.getReadyStateLabel(),
                                })

                                this.resubscribeCurrentSubscription()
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
                                    url: socketUrl,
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
                    }),
            )
            .catch((error) => {
                this.isConnected = false
                this.isConnecting = false
                this.pendingConnectPromise = null
                throw error
            })

        return this.pendingConnectPromise
    }

    handleMessage(data) {
        if (this.currentSubscription && this.currentSubscription.callbacks) {
            this.currentSubscription.callbacks.forEach((callback) => {
                try {
                    callback(data)
                } catch (error) {
                    console.error('[TradingWebSocket] callback failed', error)
                }
            })
        }
    }

    subscribe(symbol, sType, resolution, callback, marklist = []) {
        const subscriptionKey = `${sType}_${symbol}_${resolution}`

        if (this.currentSubscription && this.currentSubscription.key === subscriptionKey) {
            this.currentSubscription.callbacks.add(callback)

            if (JSON.stringify(this.currentSubscription.marklist) !== JSON.stringify(marklist)) {
                console.log('[TradingWebSocket] update subscription marklist', {
                    subscriptionKey,
                })
                this.currentSubscription.marklist = marklist

                if (this.isConnected) {
                    this.sendSubscriptionRequest(subscriptionKey, marklist)
                }
            }
        } else {
            if (this.currentSubscription && this.currentSubscription.key !== subscriptionKey) {
                console.log('[TradingWebSocket] replace subscription', {
                    from: this.currentSubscription.key,
                    to: subscriptionKey,
                })
                this.sendUnsubscriptionRequest(this.currentSubscription.key)
            }

            this.currentSubscription = {
                key: subscriptionKey,
                marklist,
                callbacks: new Set([callback]),
            }

            if (this.isConnected) {
                this.sendSubscriptionRequest(subscriptionKey, marklist)
            } else {
                this.connect().catch((error) => {
                    console.error('[TradingWebSocket] connect before subscribe failed', error)
                })
            }
        }

        return () => this.unsubscribe(callback)
    }

    unsubscribe(callback) {
        if (!this.currentSubscription) {
            return
        }

        const subscriptionKey = this.currentSubscription.key
        this.currentSubscription.callbacks.delete(callback)

        if (this.currentSubscription.callbacks.size === 0) {
            if (this.isConnected) {
                this.sendUnsubscriptionRequest(subscriptionKey)
            }

            this.currentSubscription = null
            console.log('[TradingWebSocket] unsubscribed', { subscriptionKey })
        }
    }

    sendSubscriptionRequest(subscriptionKey, marklist) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            const message = {
                action: 'subscribe',
                symbol: subscriptionKey,
                marklist,
            }

            console.log('[TradingWebSocket] send subscribe', message)
            this.ws.send(JSON.stringify(message))
            return true
        }

        console.warn('[TradingWebSocket] skip subscribe, socket not open', {
            subscriptionKey,
            readyState: this.getReadyStateLabel(),
        })
        return false
    }

    sendUnsubscriptionRequest(subscriptionKey) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            const message = {
                action: 'unsubscribe',
                symbol: subscriptionKey,
            }

            console.log('[TradingWebSocket] send unsubscribe', message)
            this.ws.send(JSON.stringify(message))
            return true
        }

        console.warn('[TradingWebSocket] skip unsubscribe, socket not open', {
            subscriptionKey,
            readyState: this.getReadyStateLabel(),
        })
        return false
    }

    resubscribeCurrentSubscription() {
        if (this.currentSubscription) {
            console.log('[TradingWebSocket] resubscribe after reconnect', {
                subscriptionKey: this.currentSubscription.key,
            })
            this.sendSubscriptionRequest(
                this.currentSubscription.key,
                this.currentSubscription.marklist,
            )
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
        this.currentSubscription = null
    }

    getConnectionStatus() {
        return this.isConnected
    }

    getCurrentSubscription() {
        return this.currentSubscription
    }

    hasActiveSubscription() {
        return this.currentSubscription !== null
    }
}

const tradingSocketService = new SocketService()

export default tradingSocketService
