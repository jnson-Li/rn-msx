import { AppState } from 'react-native'

import { getActiveContractV2WebSocketURL } from '@/api/api-domain-selector'

/**
 * 合约 WS v2 专用连接（与老的 K 线/交易 socketservice 独立）。
 * 地址：域名选择器 host + 合约 v2 path。无鉴权。
 */
// 心跳发送间隔(ms): 每隔该时间向服务端发送一次 { action: 'ping' }
const HEARTBEAT_INTERVAL = 15000
// 连接空闲超时(ms): 超过该时间未收到任何消息, 判定为半开/僵尸连接, 主动断开并触发重连
const HEARTBEAT_TIMEOUT = 30000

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
        this.heartbeatTimer = null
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

    startHeartbeat() {
        this.stopHeartbeat()
        this.lastMessageAt = Date.now()
        this.heartbeatTimer = setInterval(() => {
            if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return

            const idleMs = Date.now() - this.lastMessageAt
            if (idleMs > HEARTBEAT_TIMEOUT) {
                if (SOCKET_LOG.HEARTBEAT) {
                    console.warn('[ContractV2WebSocket] heartbeat timeout, closing socket', {
                        idleMs,
                        heartbeatTimeout: HEARTBEAT_TIMEOUT,
                    })
                }

                const socket = this.ws
                this.stopHeartbeat()
                try {
                    socket.close(4000, 'Heartbeat timeout')
                } catch (_) {}
                return
            }

            this.send({ action: 'ping' })
        }, HEARTBEAT_INTERVAL)
    }

    stopHeartbeat() {
        if (this.heartbeatTimer) {
            clearInterval(this.heartbeatTimer)
            this.heartbeatTimer = null
        }
    }

    async resolveSocketUrl() {
        this.url = await getActiveContractV2WebSocketURL(this.reconnectAttempts)
        return this.url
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
                            this.emitStatus()
                            this.startHeartbeat()

                            if (SOCKET_LOG.CONNECT) {
                                console.log('[ContractV2WebSocket] connected', { url: socketUrl })
                            }

                            resolve()
                        }

                        ws.onmessage = (event) => {
                            if (!isCurrentConnection()) return
                            // 收到任何消息(含 pong)都视为连接存活, 刷新空闲计时
                            this.lastMessageAt = Date.now()
                            try {
                                const data = JSON.parse(event.data)
                                if (
                                    data?.event === 'pong' ||
                                    data?.action === 'pong' ||
                                    data?.type === 'pong'
                                ) {
                                    return
                                }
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
