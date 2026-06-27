import { AppState } from 'react-native'

import { getActiveWebSocketBaseURL } from '@/api/api-domain-selector'

/**
 * MSX 现货专用 WebSocket 连接（与交易/行情用的 socketservice 独立，避免互相污染）。
 * 地址：{当前域名 wss}/api/v1/spot/ws，随域名选择器变化，非写死。
 */
const SPOT_WS_PATH = '/api/v1/spot/ws'
const RECONNECT_BASE_DELAY = 3000
const MAX_RECONNECT_DELAY = 30000
// 心跳发送间隔(ms):每隔该时间向服务端发送一次 { action: 'ping' }
const HEARTBEAT_INTERVAL = 20000
// 连接空闲超时(ms):超过该时间未收到任何消息,判定为半开/僵尸连接,主动断开并触发重连
// 需小于服务端的「70 秒无消息自动断开」,留出余量
const HEARTBEAT_TIMEOUT = 60000

class SpotSocketService {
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
        this.connectionToken = 0
        this.heartbeatTimer = null
        this.lastMessageAt = 0

        AppState.addEventListener('change', (nextState) => {
            if (nextState === 'background') {
                this.manuallyClosed = true
                this.clearReconnectTimer()
                this.stopHeartbeat()
                this.connectionToken += 1
                if (this.ws) {
                    const socket = this.ws
                    this.ws = null
                    socket.close(1000, 'App backgrounded')
                }
                this.isConnected = false
                this.emitStatus()
            } else {
                this.manuallyClosed = false
                this.reconnectAttempts = 0
                this.connect().catch(() => {})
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

    emitStatus() {
        this.statusListeners.forEach((listener) => {
            try {
                listener(this.isConnected)
            } catch (_) {}
        })
    }

    emitMessage(data) {
        this.messageListeners.forEach((listener) => {
            try {
                listener(data)
            } catch (_) {}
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
            // 看门狗:超过空闲超时仍未收到任何消息,判定连接已死,主动断开触发重连
            if (Date.now() - this.lastMessageAt > HEARTBEAT_TIMEOUT) {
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
        const base = await getActiveWebSocketBaseURL()
        return `${base}${SPOT_WS_PATH}`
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
        const token = ++this.connectionToken

        this.pendingConnectPromise = this.resolveSocketUrl()
            .then((url) => {
                if (this.connectionToken !== token) {
                    throw new Error('Stale spot websocket connection attempt')
                }

                return new Promise((resolve, reject) => {
                    let settled = false
                    try {
                        const ws = new WebSocket(url)
                        this.ws = ws
                        const isCurrent = () => this.connectionToken === token && this.ws === ws

                        ws.onopen = () => {
                            if (!isCurrent()) return
                            settled = true
                            this.isConnected = true
                            this.isConnecting = false
                            this.reconnectAttempts = 0
                            this.pendingConnectPromise = null
                            this.startHeartbeat()
                            this.emitStatus()
                            resolve()
                        }

                        ws.onmessage = (event) => {
                            if (!isCurrent()) return
                            // 收到任何消息(含 pong)都视为连接存活,刷新空闲计时
                            this.lastMessageAt = Date.now()
                            try {
                                const data = JSON.parse(event.data)
                                if (
                                    data?.event === 'pong' ||
                                    data?.action === 'pong' ||
                                    data?.type === 'pong'
                                )
                                    return
                                this.emitMessage(data)
                            } catch (_) {}
                        }

                        ws.onerror = () => {
                            if (!isCurrent()) return
                            this.isConnected = false
                            this.emitStatus()
                            if (!settled) {
                                settled = true
                                this.isConnecting = false
                                this.pendingConnectPromise = null
                                reject(new Error('Spot websocket error'))
                            }
                        }

                        ws.onclose = () => {
                            if (!isCurrent()) return
                            this.stopHeartbeat()
                            this.ws = null
                            this.isConnected = false
                            this.isConnecting = false
                            this.pendingConnectPromise = null
                            this.emitStatus()
                            if (!settled) {
                                settled = true
                                reject(new Error('Spot websocket closed'))
                            }
                            if (!this.manuallyClosed) {
                                this.scheduleReconnect()
                            }
                        }
                    } catch (error) {
                        settled = true
                        this.isConnecting = false
                        this.pendingConnectPromise = null
                        reject(error)
                    }
                })
            })
            .catch((error) => {
                if (this.connectionToken === token) {
                    this.isConnecting = false
                    this.pendingConnectPromise = null
                    if (!this.manuallyClosed) this.scheduleReconnect()
                }
                throw error
            })

        return this.pendingConnectPromise
    }

    scheduleReconnect() {
        if (this.manuallyClosed || this.reconnectTimer || this.isConnecting) return

        const attempt = this.reconnectAttempts + 1
        const delay = Math.min(
            RECONNECT_BASE_DELAY * Math.pow(1.5, this.reconnectAttempts),
            MAX_RECONNECT_DELAY,
        )

        this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null
            this.reconnectAttempts = attempt
            this.connect().catch(() => {})
        }, delay)
    }

    send(data) {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false
        try {
            this.ws.send(typeof data === 'object' ? JSON.stringify(data) : data)
            return true
        } catch (_) {
            return false
        }
    }

    getConnectionStatus() {
        return this.isConnected
    }
}

const spotSocketService = new SpotSocketService()

export default spotSocketService
