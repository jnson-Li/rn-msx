class PubSub {
    constructor() {
        this._events = new Map() // Map<event, Set<fn>>
    }

    on(event, fn) {
        if (typeof fn !== 'function') throw new Error('fn must be a function')
        if (!this._events.has(event)) this._events.set(event, new Set())
        this._events.get(event).add(fn)
        // 返回取消订阅函数，方便 useEffect cleanup
        return () => this.off(event, fn)
    }

    once(event, fn) {
        const wrapper = (...args) => {
            try {
                return fn(...args)
            } finally {
                this.off(event, wrapper)
            }
        }
        wrapper._original = fn
        return this.on(event, wrapper)
    }

    emit(event, ...args) {
        const set = this._events.get(event)
        if (!set) return
        for (const fn of Array.from(set)) {
            try {
                fn(...args)
            } catch (err) {
                console.error(`PubSub listener error for ${event}:`, err)
            }
        }
    }

    async emitAsync(event, ...args) {
        const set = this._events.get(event)
        if (!set) return []
        const tasks = Array.from(set).map((fn) =>
            Promise.resolve()
                .then(() => fn(...args))
                .catch((e) => {
                    console.error(e)
                    return undefined
                }),
        )
        return Promise.all(tasks)
    }

    off(event, fn) {
        if (!this._events.has(event)) return
        if (!fn) {
            this._events.delete(event)
            return
        }
        const set = this._events.get(event)
        for (const listener of Array.from(set)) {
            if (listener === fn || listener._original === fn) set.delete(listener)
        }
        if (set.size === 0) this._events.delete(event)
    }

    clear() {
        this._events.clear()
    }
}

export const pubsub = new PubSub()
