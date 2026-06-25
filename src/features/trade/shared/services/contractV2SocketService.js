import { AppState } from 'react-native'

import { getActiveContractV2WebSocketURL } from '@/api/api-domain-selector'

/**
 * 合约 WS v2 专用连接（与老的 K 线/交易 socketservice 独立）。
 * 地址：域名选择器 host + 合约 v2 path。无鉴权。
 * 心跳 / 重连 / 前后台逻辑对齐老的 socketservice。
 */
const SOCKET_LOG = {
    CONNECT: true,
    CLOSE: true,
    RECONNECT: true,
    HEARTBEAT: true,
    ERROR: true,
}

class ContractV2SocketService {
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
        this._prevAppState = AppState.currentState
        this._setupAppStateListener()
    }

    canConnectInAppState(state = this._prevAppState) {
        return state !== 'background'
    }

    tryForegroundReconnect() {
        this.manuallyClosed = false
        this.reconnectAttempts = 0
        this.connect().catch((error) => {
            if (SOCKET_LOG.ERROR) {
                console.error('[ContractV2WebSocket] foreground reconnect failed', error)
            }
        })
    }

    _setupAppStateListener() {
        AppState.addEventListener('change', (nextState) => {
            const prev = this._prevAppState
            this._prevAppState = nextState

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
                this.tryForegroundReconnect()
            }
        })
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

    async resolveSocketUrl() {
        this.url = await getActiveContractV2WebSocketURL(this.reconnectAttempts)
        return this.url
    }

    markMessageReceived() {
        this.lastMessageAt = Date.now()
        this.clearHeartbeatTimeout()
    }

    sendHeartbeat() {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return

        this.lastHeartbeatAt = Date.now()
        this.send({ action: 'ping', t: this.lastHeartbeatAt })

        this.clearHeartbeatTimeout()
        this.heartbeatTimeoutTimer = setTimeout(() => {
            const lastMessageDelta = Date.now() - (this.lastMessageAt || 0)
            if (lastMessageDelta <= this.heartbeatTimeout) return

            if (SOCKET_LOG.HEARTBEAT) {
                console.warn('[ContractV2WebSocket] heartbeat timeout, closing socket', {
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
                    console.error('[ContractV2WebSocket] status listener failed', error)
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
                    console.error('[ContractV2WebSocket] message listener failed', error)
                }
            }
        })
    }

    subscribeStatus(listener) {
        if (typeof listener !== 'function') return () => {}
        this.statusListeners.add(listener)
        try {
            listener(this.isConnected)
        } catch (_) {}
        return () => this.statusListeners.delete(listener)
    }

    subscribeMessage(listener) {
        if (typeof listener !== 'function') return () => {}
        this.messageListeners.add(listener)
        return () => this.messageListeners.delete(listener)
    }

    connect() {
        if (this.ws) {
            const state = this.ws.readyState
            if (state === WebSocket.OPEN) return Promise.resolve()
            if (state === WebSocket.CONNECTING && this.pendingConnectPromise) {
                return this.pendingConnectPromise
            }
        }

        if (this.pendingConnectPromise) return this.pendingConnectPromise

        this.manuallyClosed = false
        this.clearReconnectTimer()
        this.isConnecting = true
        const connectionToken = ++this.connectionToken

        this.pendingConnectPromise = this.resolveSocketUrl()
            .then((socketUrl) => {
                if (this.connectionToken !== connectionToken || !this.canConnectInAppState()) {
                    throw new Error('Stale contract v2 websocket connection attempt')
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
                                console.log('[ContractV2WebSocket] connected', { url: socketUrl })
                            }

                            resolve()
                        }

                        ws.onmessage = (event) => {
                            if (!isCurrentConnection()) return
                            try {
                                const data = JSON.parse(event.data)
                                this.markMessageReceived()
                                if (data?.action === 'pong' || data?.type === 'pong') return
                                this.emitMessage(data)
                            } catch (error) {
                                if (SOCKET_LOG.ERROR) {
                                    console.error('[ContractV2WebSocket] message parse failed', error)
                                }
                            }
                        }

                        ws.onerror = (event) => {
                            if (!isCurrentConnection()) return
                            if (SOCKET_LOG.ERROR) {
                                console.error('[ContractV2WebSocket] error event', {
                                    url: socketUrl,
                                    message: event?.message ?? null,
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

                            if (this.ws === ws) {
                                this.ws = null
                            }

                            this.isConnected = false
                            this.isConnecting = false
                            this.pendingConnectPromise = null
                            this.stopHeartbeat()
                            this.emitStatus()

                            if (SOCKET_LOG.CLOSE) {
                                console.warn('[ContractV2WebSocket] closed', {
                                    code: event?.code ?? null,
                                    reason: event?.reason ?? '',
                                    manual: this.manuallyClosed,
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
                if (!this.manuallyClosed) this.scheduleReconnect()
                throw error
            })

        return this.pendingConnectPromise
    }

    send(data) {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false
        try {
            this.ws.send(typeof data === 'object' ? JSON.stringify(data) : data)
            return true
        } catch (error) {
            if (SOCKET_LOG.ERROR) {
                console.error('[ContractV2WebSocket] send failed', error)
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
            console.log('[ContractV2WebSocket] schedule reconnect', { attempt: nextAttempt, delay })
        }

        this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null
            this.reconnectAttempts = nextAttempt
            this.connect().catch((error) => {
                if (SOCKET_LOG.ERROR) {
                    console.error('[ContractV2WebSocket] reconnect failed', {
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

const contractV2SocketService = new ContractV2SocketService()

export default contractV2SocketService
