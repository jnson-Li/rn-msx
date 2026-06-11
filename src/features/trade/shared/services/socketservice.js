import { AppState } from 'react-native'
import { getActiveKlineWebSocketURL } from '@/api/api-domain-selector'

const SOCKET_LOG = {
    CONNECT: true,
    CLOSE: true,
    RECONNECT: true,
    HEARTBEAT: true,
    ERROR: true,
}

class SocketService {
    constructor() {
        this.ws = null
        this.isConnected = false
        this.isConnecting = false
        this.manuallyClosed = false
        this.pendingConnectPromise = null
        this.statusListeners = new Set()
        this.messageListeners = new Set()
        this.reconnectTimer = null
        this.reconnectAttempts = 0
        this.reconnectInterval = 10000
        this.maxReconnectDelay = 60000
        this.heartbeatInterval = 15000
        this.heartbeatTimeout = 10000
        this.heartbeatTimer = null
        this.heartbeatTimeoutTimer = null
        this.lastHeartbeatAt = 0
        this.lastMessageAt = 0
        this.url = ''
        this.connectionToken = 0
        this.isAppActive = AppState.currentState === 'active'
        this._prevAppState = AppState.currentState
        this._setupAppStateListener()
    }

    canConnectInAppState(state = this._prevAppState) {
        return state !== 'background'
    }

    tryForegroundReconnect() {
        this.manuallyClosed = false
        this.reconnectAttempts = 0

        this.connect({ preferCachedUrl: true }).catch((cachedError) => {
            if (SOCKET_LOG.ERROR) {
                console.error('[TradingWebSocket] foreground cached reconnect failed', cachedError)
            }

            if (!this.canConnectInAppState()) return

            this.connect({ forceRefreshUrl: true }).catch((freshError) => {
                if (SOCKET_LOG.ERROR) {
                    console.error(
                        '[TradingWebSocket] foreground fresh reconnect failed',
                        freshError,
                    )
                }
            })
        })
    }

    _setupAppStateListener() {
        AppState.addEventListener('change', (nextState) => {
            const prev = this._prevAppState
            this._prevAppState = nextState
            this.isAppActive = this.canConnectInAppState(nextState)

            if (nextState === 'background') {
                this.manuallyClosed = true
                this.clearReconnectTimer()
                this.stopHeartbeat()
                this.reconnectAttempts = 0
                this.isConnecting = false
                this.pendingConnectPromise = null
                this.connectionToken += 1

                if (this.ws) {
                    const activeSocket = this.ws
                    this.ws = null
                    activeSocket.close(1000, 'App backgrounded')
                }

                this.isConnected = false
                this.emitStatus()
            } else if (prev === 'background' && nextState !== 'background') {
                // Start reconnecting as soon as the app leaves background.
                this.tryForegroundReconnect()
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

    clearHeartbeatTimeout() {
        if (this.heartbeatTimeoutTimer) {
            clearTimeout(this.heartbeatTimeoutTimer)
            this.heartbeatTimeoutTimer = null
        }
    }

    stopHeartbeat() {
        if (this.heartbeatTimer) {
            clearInterval(this.heartbeatTimer)
            this.heartbeatTimer = null
        }
        this.clearHeartbeatTimeout()
        this.lastHeartbeatAt = 0
    }

    async resolveSocketUrl({ preferCachedUrl = false, forceRefreshUrl = false } = {}) {
        if (preferCachedUrl && !forceRefreshUrl && this.url) {
            return this.url
        }

        this.url = await getActiveKlineWebSocketURL(this.reconnectAttempts)
        return this.url
    }

    markMessageReceived() {
        this.lastMessageAt = Date.now()
        this.clearHeartbeatTimeout()
    }

    sendHeartbeat() {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return

        this.lastHeartbeatAt = Date.now()

        this.send({
            action: 'ping',
            t: this.lastHeartbeatAt,
        })

        this.clearHeartbeatTimeout()
        this.heartbeatTimeoutTimer = setTimeout(() => {
            const lastMessageDelta = Date.now() - (this.lastMessageAt || 0)

            if (lastMessageDelta <= this.heartbeatTimeout) {
                return
            }

            if (SOCKET_LOG.HEARTBEAT) {
                console.warn('[TradingWebSocket] heartbeat timeout, closing socket', {
                    lastMessageDelta,
                    heartbeatTimeout: this.heartbeatTimeout,
                })
            }

            if (this.ws) {
                this.ws.close(4000, 'Heartbeat timeout')
            }
        }, this.heartbeatTimeout)
    }

    startHeartbeat() {
        this.stopHeartbeat()
        this.markMessageReceived()
        this.heartbeatTimer = setInterval(() => {
            this.sendHeartbeat()
        }, this.heartbeatInterval)
    }

    emitStatus() {
        this.statusListeners.forEach((listener) => {
            try {
                listener(this.isConnected)
            } catch (error) {
                if (SOCKET_LOG.ERROR) {
                    console.error('[TradingWebSocket] status listener failed', error)
                }
            }
        })
    }

    emitMessage(data) {
        this.messageListeners.forEach((listener) => {
            try {
                listener(data)
            } catch (error) {
                if (SOCKET_LOG.ERROR) {
                    console.error('[TradingWebSocket] message listener failed', error)
                }
            }
        })
    }

    subscribeStatus(listener) {
        if (typeof listener !== 'function') return () => {}

        this.statusListeners.add(listener)

        try {
            listener(this.isConnected)
        } catch (error) {
            if (SOCKET_LOG.ERROR) {
                console.error('[TradingWebSocket] initial status listener failed', error)
            }
        }

        return () => {
            this.statusListeners.delete(listener)
        }
    }

    subscribeMessage(listener) {
        if (typeof listener !== 'function') return () => {}

        this.messageListeners.add(listener)

        return () => {
            this.messageListeners.delete(listener)
        }
    }

    connect(options = {}) {
        const { preferCachedUrl = false, forceRefreshUrl = false } = options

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
        const connectionToken = ++this.connectionToken

        this.pendingConnectPromise = this.resolveSocketUrl({ preferCachedUrl, forceRefreshUrl })
            .then((socketUrl) => {
                if (this.connectionToken !== connectionToken || !this.canConnectInAppState()) {
                    throw new Error('Stale websocket connection attempt')
                }

                return new Promise((resolve, reject) => {
                    let settled = false

                    try {
                        const ws = new WebSocket(socketUrl)
                        this.ws = ws
                        const isCurrentConnection = () =>
                            this.connectionToken === connectionToken && this.ws === ws

                        ws.onopen = () => {
                            if (!isCurrentConnection()) return
                            settled = true
                            this.isConnected = true
                            this.isConnecting = false
                            this.reconnectAttempts = 0
                            this.pendingConnectPromise = null
                            this.lastMessageAt = Date.now()
                            this.emitStatus()
                            this.startHeartbeat()

                            if (SOCKET_LOG.CONNECT) {
                                console.log('[TradingWebSocket] connected', {
                                    url: socketUrl,
                                    readyState: this.getReadyStateLabel(),
                                })
                            }

                            resolve()
                        }

                        ws.onmessage = (event) => {
                            if (!isCurrentConnection()) return
                            try {
                                const data = JSON.parse(event.data)
                                this.markMessageReceived()

                                if (data?.action === 'pong' || data?.type === 'pong') {
                                    return
                                }

                                this.emitMessage(data)
                            } catch (error) {
                                if (SOCKET_LOG.ERROR) {
                                    console.error('[TradingWebSocket] message parse failed', error)
                                }
                            }
                        }

                        ws.onerror = (event) => {
                            if (!isCurrentConnection()) return
                            if (SOCKET_LOG.ERROR) {
                                console.error('[TradingWebSocket] error event', {
                                    url: socketUrl,
                                    readyState: this.getReadyStateLabel(),
                                    message: event?.message ?? null,
                                    isTrusted: event?.isTrusted ?? null,
                                })
                            }

                            this.isConnected = false
                            this.stopHeartbeat()
                            this.emitStatus()

                            if (!settled) {
                                settled = true
                                this.isConnecting = false
                                this.pendingConnectPromise = null
                                reject(event)
                            }
                        }

                        ws.onclose = (event) => {
                            if (!isCurrentConnection()) return
                            const wasActiveSocket = this.ws === ws

                            if (wasActiveSocket) {
                                this.ws = null
                            }

                            this.isConnected = false
                            this.isConnecting = false
                            this.pendingConnectPromise = null
                            this.stopHeartbeat()
                            this.emitStatus()

                            if (SOCKET_LOG.CLOSE) {
                                console.warn('[TradingWebSocket] closed', {
                                    code: event?.code ?? null,
                                    reason: event?.reason ?? '',
                                    wasClean: event?.wasClean ?? null,
                                    manual: this.manuallyClosed,
                                    reconnectAttempts: this.reconnectAttempts,
                                })
                            }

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
                        this.stopHeartbeat()
                        this.emitStatus()
                        reject(error)
                    }
                })
            })
            .catch((error) => {
                if (this.connectionToken !== connectionToken) {
                    throw error
                }
                this.isConnected = false
                this.isConnecting = false
                this.pendingConnectPromise = null
                this.stopHeartbeat()
                this.emitStatus()
                throw error
            })

        return this.pendingConnectPromise
    }

    send(data) {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
            return false
        }

        try {
            if (typeof data === 'object') {
                this.ws.send(JSON.stringify(data))
            } else {
                this.ws.send(data)
            }
            return true
        } catch (error) {
            if (SOCKET_LOG.ERROR) {
                console.error('[TradingWebSocket] send failed', error)
            }
            return false
        }
    }

    scheduleReconnect() {
        if (
            !this.canConnectInAppState() ||
            this.manuallyClosed ||
            this.reconnectTimer ||
            this.isConnecting
        ) {
            return
        }

        const nextAttempt = this.reconnectAttempts + 1
        const delay = Math.min(
            this.reconnectInterval * Math.pow(1.5, this.reconnectAttempts),
            this.maxReconnectDelay,
        )

        if (SOCKET_LOG.RECONNECT) {
            console.log('[TradingWebSocket] schedule reconnect', {
                attempt: nextAttempt,
                delay,
            })
        }

        this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null
            this.reconnectAttempts = nextAttempt

            this.connect().catch((error) => {
                if (SOCKET_LOG.ERROR) {
                    console.error('[TradingWebSocket] reconnect failed', {
                        attempt: this.reconnectAttempts,
                        error,
                    })
                }
            })
        }, delay)
    }

    disconnect(code = 1000, reason = 'Manual disconnect') {
        this.manuallyClosed = true
        this.clearReconnectTimer()
        this.stopHeartbeat()
        this.pendingConnectPromise = null
        this.reconnectAttempts = 0
        this.isConnecting = false
        this.connectionToken += 1

        if (this.ws) {
            const activeSocket = this.ws
            this.ws = null
            activeSocket.close(code, reason)
        }

        this.isConnected = false
        this.emitStatus()
    }

    getConnectionStatus() {
        return this.isConnected
    }
}

const tradingSocketService = new SocketService()

export default tradingSocketService
