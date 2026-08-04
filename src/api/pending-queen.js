import axios from 'axios'
const pendingMap = new Map()

/** 同 key 请求在该窗口内视为重复，直接放行且不登记 */
const DEDUPE_WINDOW = 1000 * 3

const buildPendingKey = (config) =>
    `${config.method}-${config.url}-${JSON.stringify({
        params: config.params,
        data: config.data,
    })}`

// 请求拦截器里 config.data 还是原始对象，到响应拦截器时 axios 已把它序列化成字符串，
// 两头现算的 key 对不上，POST 的记录因此永远删不掉、在 pendingMap 里越积越久。
// 所以 key 只在 addPending 算一次并挂到 config 上，后续一律复用。
const getPendingKey = (config) => {
    if (!config) return ''
    return config.__pendingKey || buildPendingKey(config)
}

export const addPending = (config) => {
    if (!config) return

    const pendingKey = buildPendingKey(config)
    config.__pendingKey = pendingKey

    const existing = pendingMap.get(pendingKey)
    if (existing && new Date().getTime() - existing.timestamp <= DEDUPE_WINDOW) {
        // 窗口内的重复请求：照常发出，但不登记，也不碰别人的记录
        return
    }

    // 过期记录直接丢弃，绝不 cancel 旧请求：被取消的请求在 request.js 里走
    // `return new Promise(() => {})`，promise 永不 settle，等它的调用方（如资产 tab 的
    // 下拉刷新）会一直转圈，且 keepMounted 的 tab 不卸载，切来切去也恢复不了。
    const entry = { timestamp: new Date().getTime() }
    config.__pendingEntry = entry
    config.cancelToken = new axios.CancelToken((cancel) => {
        entry.cancel = cancel
    })
    pendingMap.set(pendingKey, entry)
}

export const removePending = (config) => {
    if (!config) return

    // 窗口内被放行的重复请求没有登记，它先返回时不能把仍在飞的那条记录抹掉
    const entry = config.__pendingEntry
    if (!entry) return

    const pendingKey = getPendingKey(config)
    if (pendingMap.get(pendingKey) === entry) {
        pendingMap.delete(pendingKey)
    }
}

// 取消所有pending的请求
// 注意：被取消的请求 promise 永不 settle（见 request.js 的 isCancel 分支），
// 调用方的 loading 不会自己结束，除非确定没人在等结果，否则不要用。
export const cancelAllPending = () => {
    for (const [key, { cancel }] of pendingMap.entries()) {
        cancel?.('手动取消所有请求')
        pendingMap.delete(key)
    }
}

export const PendingQueen = { getPendingKey, addPending, removePending }
