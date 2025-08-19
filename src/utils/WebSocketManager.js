import NetInfo from '@react-native-community/netinfo'
import { AppState } from 'react-native'

/**
 * WebSocket 连接状态枚举
 */
export const WebSocketState = {
    CONNECTING: 0,
    OPEN: 1,
    CLOSING: 2,
    CLOSED: 3,
}

/**
 * WebSocket 管理类
 * 包含重连机制、心跳检测、消息队列、网络状态监听等功能
 */
class WebSocketManager {
    constructor() {
        this.ws = null
        this.url = ''
        this.protocols = []
        this.isConnected = false
        this.isConnecting = false
        this.isManualClose = false

        // 重连配置
        this.reconnectAttempts = 0
        this.maxReconnectAttempts = 5
        this.reconnectInterval = 1000 // 初始重连间隔 1秒
        this.maxReconnectInterval = 30000 // 最大重连间隔 30秒
        this.reconnectDecay = 1.5 // 重连间隔递增倍数
        this.reconnectTimer = null

        // 心跳配置
        this.heartbeatInterval = 30000 // 心跳间隔 30秒
        this.heartbeatTimer = null
        this.heartbeatTimeoutTimer = null
        this.heartbeatTimeout = 5000 // 心跳超时 5秒
        this.heartbeatMessage = JSON.stringify({ type: 'ping' })
        this.lastHeartbeatTime = 0

        // 消息队列
        this.messageQueue = []
        this.maxQueueSize = 100

        // 事件监听器
        this.listeners = {
            open: [],
            message: [],
            error: [],
            close: [],
            reconnect: [],
            heartbeat: [],
        }

        // 网络状态监听
        this.netInfoUnsubscribe = null
        this.appStateSubscription = null
        this.isNetworkConnected = true

        // 统计信息
        this.stats = {
            totalConnections: 0,
            totalReconnections: 0,
            totalMessages: 0,
            totalErrors: 0,
            lastConnectTime: null,
            lastDisconnectTime: null,
        }

        this.initNetworkListener()
        this.initAppStateListener()
    }

    /**
     * 初始化网络状态监听
     */
    initNetworkListener() {
        this.netInfoUnsubscribe = NetInfo.addEventListener((state) => {
            const wasConnected = this.isNetworkConnected
            this.isNetworkConnected = state.isConnected

            // 网络从断开到连接时，尝试重连
            if (
                !wasConnected &&
                this.isNetworkConnected &&
                !this.isConnected &&
                !this.isManualClose
            ) {
                console.log('[WebSocket] 网络已恢复，尝试重连')
                this.reconnect()
            }

            // 网络断开时，停止心跳
            if (!this.isNetworkConnected) {
                this.stopHeartbeat()
            }
        })
    }

    /**
     * 初始化应用状态监听
     */
    initAppStateListener() {
        this.appStateSubscription = AppState.addEventListener('change', (nextAppState) => {
            if (nextAppState === 'active' && !this.isConnected && !this.isManualClose) {
                // 应用从后台回到前台时，检查连接状态
                console.log('[WebSocket] 应用回到前台，检查连接状态')
                setTimeout(() => {
                    if (!this.isConnected && this.isNetworkConnected) {
                        this.reconnect()
                    }
                }, 1000)
            }
        })
    }

    /**
     * 连接 WebSocket
     * @param {string} url WebSocket 地址
     * @param {string|string[]} protocols 协议
     * @param {Object} options 连接选项
     */
    connect(url, protocols = [], options = {}) {
        if (this.isConnecting || this.isConnected) {
            console.warn('[WebSocket] 连接已存在或正在连接中')
            return Promise.resolve()
        }

        this.url = url
        this.protocols = protocols
        this.isManualClose = false
        this.isConnecting = true

        // 合并默认选项
        const defaultOptions = {
            timeout: 10000,
            headers: {},
            ...options,
        }

        return new Promise((resolve, reject) => {
            try {
                console.log(`[WebSocket] 开始连接: ${url}`)

                // 创建 WebSocket 连接
                this.ws = new WebSocket(url, protocols)

                // 连接超时处理
                const connectTimeout = setTimeout(() => {
                    if (this.ws && this.ws.readyState === WebSocketState.CONNECTING) {
                        console.error('[WebSocket] 连接超时')
                        this.ws.close()
                        this.isConnecting = false
                        reject(new Error('连接超时'))
                    }
                }, defaultOptions.timeout)

                this.ws.onopen = (event) => {
                    clearTimeout(connectTimeout)
                    this.isConnecting = false
                    this.isConnected = true
                    this.reconnectAttempts = 0
                    this.stats.totalConnections++
                    this.stats.lastConnectTime = new Date()

                    console.log('[WebSocket] 连接成功')

                    // 发送队列中的消息
                    this.flushMessageQueue()

                    // 开始心跳
                    this.startHeartbeat()

                    // 触发事件
                    this.emit('open', event)
                    resolve()
                }

                this.ws.onmessage = (event) => {
                    this.stats.totalMessages++
                    this.lastHeartbeatTime = Date.now()

                    try {
                        // 尝试解析 JSON 消息
                        const data = JSON.parse(event.data)

                        // 处理心跳响应
                        if (data.type === 'pong') {
                            this.emit('heartbeat', data)
                            return
                        }

                        this.emit('message', data, event)
                    } catch (error) {
                        // 非 JSON 消息直接传递
                        this.emit('message', event.data, event)
                    }
                }

                this.ws.onerror = (error) => {
                    console.error('[WebSocket] 连接错误:', error)
                    this.stats.totalErrors++
                    this.emit('error', error)

                    if (this.isConnecting) {
                        clearTimeout(connectTimeout)
                        this.isConnecting = false
                        reject(error)
                    }
                }

                this.ws.onclose = (event) => {
                    clearTimeout(connectTimeout)
                    this.isConnecting = false
                    this.isConnected = false
                    this.stats.lastDisconnectTime = new Date()

                    this.stopHeartbeat()

                    console.log(`[WebSocket] 连接关闭: code=${event.code}, reason=${event.reason}`)

                    this.emit('close', event)

                    // 非手动关闭且网络正常时，尝试重连
                    if (
                        !this.isManualClose &&
                        this.isNetworkConnected &&
                        this.shouldReconnect(event.code)
                    ) {
                        this.scheduleReconnect()
                    }
                }
            } catch (error) {
                this.isConnecting = false
                console.error('[WebSocket] 创建连接失败:', error)
                reject(error)
            }
        })
    }

    /**
     * 判断是否应该重连
     * @param {number} closeCode 关闭代码
     */
    shouldReconnect(closeCode) {
        // 1000-1015 是正常关闭代码，通常不需要重连
        const normalCloseCodes = [
            1000, 1001, 1002, 1003, 1007, 1008, 1009, 1010, 1011, 1012, 1013, 1014, 1015,
        ]
        return !normalCloseCodes.includes(closeCode)
    }

    /**
     * 安排重连
     */
    scheduleReconnect() {
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.error('[WebSocket] 已达到最大重连次数，停止重连')
            return
        }

        const timeout = Math.min(
            this.reconnectInterval * Math.pow(this.reconnectDecay, this.reconnectAttempts),
            this.maxReconnectInterval,
        )

        console.log(`[WebSocket] ${timeout}ms 后尝试第 ${this.reconnectAttempts + 1} 次重连`)

        this.reconnectTimer = setTimeout(() => {
            this.reconnect()
        }, timeout)
    }

    /**
     * 重连
     */
    reconnect() {
        if (this.isConnected || this.isConnecting || this.isManualClose) {
            return
        }

        this.reconnectAttempts++
        this.stats.totalReconnections++

        console.log(`[WebSocket] 开始第 ${this.reconnectAttempts} 次重连`)

        this.emit('reconnect', {
            attempt: this.reconnectAttempts,
            maxAttempts: this.maxReconnectAttempts,
        })

        this.connect(this.url, this.protocols).catch((error) => {
            console.error(`[WebSocket] 第 ${this.reconnectAttempts} 次重连失败:`, error)
        })
    }

    /**
     * 发送消息
     * @param {any} message 消息内容
     * @param {boolean} force 是否强制发送（忽略连接状态）
     */
    send(message, force = false) {
        const messageStr = typeof message === 'string' ? message : JSON.stringify(message)

        if (this.isConnected && this.ws.readyState === WebSocketState.OPEN) {
            try {
                this.ws.send(messageStr)
                return true
            } catch (error) {
                console.error('[WebSocket] 发送消息失败:', error)

                if (!force) {
                    this.addToQueue(messageStr)
                }
                return false
            }
        } else {
            if (!force) {
                console.log('[WebSocket] 连接未建立，消息已加入队列')
                this.addToQueue(messageStr)
            }
            return false
        }
    }

    /**
     * 添加消息到队列
     * @param {string} message 消息
     */
    addToQueue(message) {
        if (this.messageQueue.length >= this.maxQueueSize) {
            // 队列满时，移除最旧的消息
            this.messageQueue.shift()
            console.warn('[WebSocket] 消息队列已满，移除最旧消息')
        }

        this.messageQueue.push({
            message,
            timestamp: Date.now(),
        })
    }

    /**
     * 发送队列中的消息
     */
    flushMessageQueue() {
        console.log(`[WebSocket] 发送队列中的 ${this.messageQueue.length} 条消息`)

        while (this.messageQueue.length > 0 && this.isConnected) {
            const { message } = this.messageQueue.shift()
            this.send(message, true)
        }
    }

    /**
     * 清空消息队列
     */
    clearMessageQueue() {
        this.messageQueue = []
        console.log('[WebSocket] 消息队列已清空')
    }

    /**
     * 开始心跳检测
     */
    startHeartbeat() {
        this.stopHeartbeat()
        this.lastHeartbeatTime = Date.now()

        this.heartbeatTimer = setInterval(() => {
            if (this.isConnected) {
                this.sendHeartbeat()
            }
        }, this.heartbeatInterval)
    }

    /**
     * 停止心跳检测
     */
    stopHeartbeat() {
        if (this.heartbeatTimer) {
            clearInterval(this.heartbeatTimer)
            this.heartbeatTimer = null
        }

        if (this.heartbeatTimeoutTimer) {
            clearTimeout(this.heartbeatTimeoutTimer)
            this.heartbeatTimeoutTimer = null
        }
    }

    /**
     * 发送心跳
     */
    sendHeartbeat() {
        if (!this.isConnected) return

        this.send(this.heartbeatMessage, true)

        // 设置心跳超时
        this.heartbeatTimeoutTimer = setTimeout(() => {
            console.error('[WebSocket] 心跳超时，关闭连接')
            this.close(4000, '心跳超时')
        }, this.heartbeatTimeout)
    }

    /**
     * 设置心跳消息
     * @param {string|Object} message 心跳消息
     */
    setHeartbeatMessage(message) {
        this.heartbeatMessage = typeof message === 'string' ? message : JSON.stringify(message)
    }

    /**
     * 关闭连接
     * @param {number} code 关闭代码
     * @param {string} reason 关闭原因
     */
    close(code = 1000, reason = '正常关闭') {
        this.isManualClose = true

        // 清理定时器
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer)
            this.reconnectTimer = null
        }

        this.stopHeartbeat()

        if (this.ws) {
            this.ws.close(code, reason)
        }

        this.isConnected = false
        this.isConnecting = false
        console.log(`[WebSocket] 手动关闭连接: ${reason}`)
    }

    /**
     * 重新连接（重置重连次数）
     */
    restart() {
        this.close(1000, '重启连接')
        this.reconnectAttempts = 0

        setTimeout(() => {
            this.isManualClose = false
            this.connect(this.url, this.protocols)
        }, 1000)
    }

    /**
     * 添加事件监听器
     * @param {string} event 事件名称
     * @param {Function} callback 回调函数
     */
    on(event, callback) {
        if (this.listeners[event]) {
            this.listeners[event].push(callback)
        }
    }

    /**
     * 移除事件监听器
     * @param {string} event 事件名称
     * @param {Function} callback 回调函数
     */
    off(event, callback) {
        if (this.listeners[event]) {
            const index = this.listeners[event].indexOf(callback)
            if (index > -1) {
                this.listeners[event].splice(index, 1)
            }
        }
    }

    /**
     * 移除所有事件监听器
     * @param {string} event 事件名称（可选）
     */
    removeAllListeners(event) {
        if (event) {
            this.listeners[event] = []
        } else {
            Object.keys(this.listeners).forEach((key) => {
                this.listeners[key] = []
            })
        }
    }

    /**
     * 触发事件
     * @param {string} event 事件名称
     * @param {...any} args 参数
     */
    emit(event, ...args) {
        if (this.listeners[event]) {
            this.listeners[event].forEach((callback) => {
                try {
                    callback(...args)
                } catch (error) {
                    console.error(`[WebSocket] 事件监听器执行错误 (${event}):`, error)
                }
            })
        }
    }

    /**
     * 获取连接状态
     */
    getReadyState() {
        return this.ws ? this.ws.readyState : WebSocketState.CLOSED
    }

    /**
     * 获取连接统计信息
     */
    getStats() {
        return {
            ...this.stats,
            currentState: this.getReadyState(),
            isConnected: this.isConnected,
            reconnectAttempts: this.reconnectAttempts,
            queueSize: this.messageQueue.length,
            isNetworkConnected: this.isNetworkConnected,
        }
    }

    /**
     * 检查连接健康状态
     */
    checkHealth() {
        const now = Date.now()
        const timeSinceLastHeartbeat = now - this.lastHeartbeatTime

        return {
            isHealthy: this.isConnected && timeSinceLastHeartbeat < this.heartbeatInterval * 2,
            timeSinceLastHeartbeat,
            isConnected: this.isConnected,
            queueSize: this.messageQueue.length,
        }
    }

    /**
     * 设置重连配置
     * @param {Object} config 重连配置
     */
    setReconnectConfig(config) {
        const { maxAttempts, interval, maxInterval, decay } = config

        if (maxAttempts !== undefined) this.maxReconnectAttempts = maxAttempts
        if (interval !== undefined) this.reconnectInterval = interval
        if (maxInterval !== undefined) this.maxReconnectInterval = maxInterval
        if (decay !== undefined) this.reconnectDecay = decay
    }

    /**
     * 设置心跳配置
     * @param {Object} config 心跳配置
     */
    setHeartbeatConfig(config) {
        const { interval, timeout, message } = config

        if (interval !== undefined) {
            this.heartbeatInterval = interval
            if (this.heartbeatTimer) {
                this.startHeartbeat() // 重启心跳以应用新间隔
            }
        }
        if (timeout !== undefined) this.heartbeatTimeout = timeout
        if (message !== undefined) this.setHeartbeatMessage(message)
    }

    /**
     * 设置消息队列最大大小
     * @param {number} size 队列大小
     */
    setMaxQueueSize(size) {
        this.maxQueueSize = size

        // 如果当前队列超过新的限制，截断队列
        if (this.messageQueue.length > size) {
            this.messageQueue = this.messageQueue.slice(-size)
        }
    }

    /**
     * 销毁实例，清理所有资源
     */
    destroy() {
        this.close(1000, '销毁实例')

        // 清理网络监听
        if (this.netInfoUnsubscribe) {
            this.netInfoUnsubscribe()
            this.netInfoUnsubscribe = null
        }

        // 清理应用状态监听
        if (this.appStateSubscription) {
            this.appStateSubscription.remove()
            this.appStateSubscription = null
        }

        // 清理所有监听器
        this.removeAllListeners()

        // 清空消息队列
        this.clearMessageQueue()

        console.log('[WebSocket] 实例已销毁')
    }

    /**
     * 获取实例信息（用于调试）
     */
    getDebugInfo() {
        return {
            url: this.url,
            protocols: this.protocols,
            state: this.getReadyState(),
            isConnected: this.isConnected,
            isConnecting: this.isConnecting,
            isManualClose: this.isManualClose,
            reconnectAttempts: this.reconnectAttempts,
            queueSize: this.messageQueue.length,
            listenersCount: Object.keys(this.listeners).reduce((total, key) => {
                return total + this.listeners[key].length
            }, 0),
            stats: this.getStats(),
            health: this.checkHealth(),
        }
    }
}

// 创建单例实例
const websocketManager = new WebSocketManager()

export default websocketManager

// 也可以导出类本身，供需要创建多个实例的场景使用
export { WebSocketManager }
