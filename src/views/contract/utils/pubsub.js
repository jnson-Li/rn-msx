class PubSub {
    constructor() {
        this.events = new Map() // 存储事件及其回调
        this.cache = new Map() // 缓存
    }

    /**
     * 订阅事件
     * @param {string} eventName - 事件名称
     * @param {Function} callback - 回调函数
     * @param {Object} [options] - 配置选项
     * @param {boolean} [options.once=false] - 是否只执行一次
     * @returns {Function} 取消订阅的函数
     */
    subscribe(eventName, callback, { once = false, immediate = true } = {}) {
        if (!this.events.has(eventName)) {
            this.events.set(eventName, new Set())
        }

        const wrapper = (...args) => {
            try {
                callback(...args)
            } catch (err) {
                console.error(`PubSub error in ${eventName}:`, err)
            } finally {
                if (once) this.unsubscribe(eventName, wrapper)
            }
        }

        this.events.get(eventName).add(wrapper)

        // 订阅时如果缓存中有数据，直接执行
        if (immediate && this.cache.has(eventName)) {
            try {
                callback(...this.cache.get(eventName))
            } catch (err) {
                console.error(`PubSub error in ${eventName}:`, err)
            }
        }
        return () => this.unsubscribe(eventName, wrapper)
    }

    /**
     * 一次性订阅
     */
    once(eventName, callback) {
        return this.subscribe(eventName, callback, { once: true })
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
                console.log(`已取消 ${eventName} 所有订阅`)
            }
        }
    }

    /**
     * 发布事件
     * @param {string} eventName - 事件名称
     * @param {...any} args - 传递给回调的参数
     */
    publish(eventName, ...args) {

        this.cache.set(eventName, args)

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
     * 异步发布
     */
    publishAsync(eventName, ...args) {
        const callbacks = this.events.get(eventName)
        if (!callbacks) return Promise.resolve()

        const promises = Array.from(callbacks).map((callback) => {
            return new Promise((resolve) => {
                setTimeout(() => {
                    try {
                        const result = callback(...args)
                        resolve(result)
                    } catch (err) {
                        console.error(`PubSub error in ${eventName}:`, err)
                        resolve(null)
                    }
                }, 0)
            })
        })

        return Promise.all(promises)
    }
    /**
     * 清理缓存
     */
    clearCache(eventName) {
        if (eventName) {
            this.cache.delete(eventName)
        } else {
            this.cache.clear()
        }
    }
    /**
     * 清除所有订阅
     */
    clear() {
        console.log('[ clear ] >', this.events)

        this.events.clear()
        this.cache.clear()
    }
}

export const pubSub = new PubSub()
