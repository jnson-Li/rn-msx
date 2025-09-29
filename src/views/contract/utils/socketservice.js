import { log } from '@react-native-firebase/crashlytics'

class SocketService {
    constructor() {
        this.ws = null
        this.isConnected = false
        // 单订阅管理 - 只保存当前活跃订阅
        this.currentSubscription = null // { key, marklist, callback }
        this.reconnectTimer = null
        this.reconnectAttempts = 0
        this.maxReconnectAttempts = 5
        this.reconnectInterval = 10000
        this.url = `${process.env.EXPO_PUBLIC_WEBSOKET_PATH}/api/v1/ws/kline?t=0`
    }

    // 连接WebSocket
    connect() {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            return Promise.resolve()
        }

        return new Promise((resolve, reject) => {
            try {
                this.ws = new WebSocket(this.url)

                this.ws.onopen = () => {
                    console.log('TradingWebSocket 连接成功')
                    this.isConnected = true
                    this.reconnectAttempts = 0

                    // 重新订阅当前订阅
                    this.resubscribeCurrentSubscription()
                    resolve()
                }

                this.ws.onmessage = (event) => {
                    try {
                        const data = JSON.parse(event.data)
                        this.handleMessage(data)
                    } catch (error) {
                        console.error('WebSocket 消息解析失败:', error)
                    }
                }

                this.ws.onerror = (error) => {
                    console.error('WebSocket 错误:', error)
                    this.isConnected = false
                    reject(error)
                }

                this.ws.onclose = () => {
                    console.log('WebSocket 连接关闭')
                    this.isConnected = false
                    this.scheduleReconnect()
                }
            } catch (error) {
                reject(error)
            }
        })
    }

    // 处理接收到的消息
    handleMessage(data) {
        // 如果有当前订阅，调用其回调函数
        if (this.currentSubscription && this.currentSubscription.callbacks) {
            this.currentSubscription.callbacks.forEach((callback) => {
                try {
                    // console.log('handleMessage', callback)
                    callback(data)
                } catch (error) {
                    console.error('回调函数执行错误:', error)
                }
            })
        }
    }

    subscribe(symbol, sType, resolution, callback, marklist = []) {
        const subscriptionKey = `${sType}_${symbol}_${resolution}`

        // 如果当前订阅的key相同，直接添加回调函数
        if (this.currentSubscription && this.currentSubscription.key === subscriptionKey) {
            this.currentSubscription.callbacks.add(callback)
            // 检查 marklist 是否需要更新
            if (JSON.stringify(this.currentSubscription.marklist) !== JSON.stringify(marklist)) {
                console.log(`更新订阅的 marklist: ${subscriptionKey}`)
                this.currentSubscription.marklist = marklist
                // 重新发送订阅请求以更新 marklist
                if (this.isConnected) {
                    this.sendSubscriptionRequest(subscriptionKey, marklist)
                }
            }
        } else {
            // 如果有当前订阅且不同于新订阅，先取消当前订阅
            if (this.currentSubscription && this.currentSubscription.key !== subscriptionKey) {
                console.log(`取消之前的订阅: ${this.currentSubscription.key}`)
                this.sendUnsubscriptionRequest(this.currentSubscription.key)
            }

            this.currentSubscription = {
                key: subscriptionKey,
                marklist,
                callbacks: new Set([callback]),
            }

            // 如果已连接，立即发送订阅请求
            if (this.isConnected) {
                this.sendSubscriptionRequest(subscriptionKey, marklist)
            }
        }

        // 返回取消订阅的函数
        return () => this.unsubscribe(callback)
    }

    // 取消当前订阅
    unsubscribe(callback) {
        if (this.currentSubscription) {
            const subscriptionKey = this.currentSubscription.key
            this.currentSubscription.callbacks.delete(callback)

            if (this.currentSubscription.callbacks.size === 0) {
                // 发送取消订阅请求
                if (this.isConnected) {
                    this.sendUnsubscriptionRequest(subscriptionKey)
                }

                // 清除当前订阅
                this.currentSubscription = null
                console.log(`已取消订阅: ${subscriptionKey}`)
            }
        }
    }

    // 发送订阅请求
    sendSubscriptionRequest(subscriptionKey, marklist) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            const message = {
                action: 'subscribe',
                symbol: subscriptionKey,
                marklist: marklist,
            }

            console.log('发送订阅请求:', message)
            this.ws.send(JSON.stringify(message))
        }
    }

    // 发送取消订阅请求
    sendUnsubscriptionRequest(subscriptionKey) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            const message = {
                action: 'unsubscribe',
                symbol: subscriptionKey,
            }

            console.log('发送取消订阅请求:', message)
            this.ws.send(JSON.stringify(message))
        }
    }

    // 重新订阅当前订阅
    resubscribeCurrentSubscription() {
        if (this.currentSubscription) {
            console.log(`重连后重新订阅: ${this.currentSubscription.key}`)
            this.sendSubscriptionRequest(
                this.currentSubscription.key,
                this.currentSubscription.marklist,
            )
        }
    }

    // 安排重连
    scheduleReconnect() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectTimer = setTimeout(() => {
                this.reconnectAttempts++
                console.log(`尝试重连 (${this.reconnectAttempts}/${this.maxReconnectAttempts})`)
                this.connect().catch(() => {
                    // 重连失败，会再次触发 onclose
                })
            }, this.reconnectInterval)
        } else {
            console.error('WebSocket 重连次数已达上限')
        }
    }

    // 断开连接
    disconnect() {
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer)
        }

        if (this.ws) {
            this.ws.close()
        }

        this.isConnected = false
        this.currentSubscription = null
    }

    // 获取连接状态
    getConnectionStatus() {
        return this.isConnected
    }

    // 获取当前订阅信息
    getCurrentSubscription() {
        return this.currentSubscription
    }

    // 检查是否有活跃订阅
    hasActiveSubscription() {
        return this.currentSubscription !== null
    }
}

const tradingSocketService = new SocketService()

// 在应用启动时连接
tradingSocketService.connect().catch(console.error)

export default tradingSocketService
