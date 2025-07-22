class PubSub {
    constructor() {
        this.events = new Map() // 存储事件及其回调
    }

    /**
     * 订阅事件
     * @param {string} eventName - 事件名称
     * @param {Function} callback - 回调函数
     * @returns {Function} 取消订阅的函数
     */
    subscribe(eventName, callback) {
        if (!this.events.has(eventName)) {
            this.events.set(eventName, new Set())
        }
        const eventCallbacks = this.events.get(eventName)
        eventCallbacks.add(callback)

        return () => this.unsubscribe(eventName, callback)
    }

    /**
     * 取消订阅
     * @param {string} eventName - 事件名称
     * @param {Function} callback - 回调函数
     */
    unsubscribe(eventName, callback) {
        if (this.events.has(eventName)) {
            const callbacks = this.events.get(eventName)
            callbacks.delete(callback)

            if (callbacks.size === 0) {
                this.events.delete(eventName)
            }
        }
    }

    /**
     * 发布事件
     * @param {string} eventName - 事件名称
     * @param {...any} args - 传递给回调的参数
     */
    publish(eventName, ...args) {
        console.log('[ eventName ] >', this.events.has(eventName))

        if (this.events.has(eventName)) {
            this.events.get(eventName).forEach((callback) => {
                try {
                    callback(...args)
                } catch (err) {
                    console.error(`PubSub error in ${eventName}:`, err)
                }
            })
        }
    }

    /**
     * 清除所有订阅
     */
    clear() {
        this.events.clear()
    }
}

// 导出一个单例实例（推荐大多数场景使用）
export const pubSub = new PubSub()
