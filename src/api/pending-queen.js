import axios, { AxiosRequestConfig } from 'axios'
const CancelToken = axios.CancelToken
const source = CancelToken.source()
const pendingMap = new Map()
pendingMap.clear() // 初始化清除所有请求

const getPendingKey = (config) => {
    return `${config.method}-${config.url}-${JSON.stringify({
        params: config.params,
        data: config.data,
    })}`
}

export const addPending = async (config) => {
    config.cancelToken = source.token
    const pendingKey = getPendingKey(config)
    // console.log('addPending', config)
    // 请求存在,根据时间间隔判断取消哪次请求
    if (pendingMap.has(pendingKey)) {
        const { timestamp, cancel } = pendingMap.get(pendingKey)
        if (new Date().getTime() - timestamp > 1000 * 2) {
            cancel('请求存在，重新请求')
            pendingMap.delete(pendingKey)
        } else {
            console.warn('[ 取消请求 ] >', config.url)
            source.cancel('请求重复，已取消')
        }
    }
    if (!pendingMap.has(pendingKey)) {
        // 当前请求不存在,设置取消函数备用
        config.cancelToken = new axios.CancelToken((cancel) => {
            pendingMap.set(pendingKey, { cancel, timestamp: new Date().getTime() })
        })
    }
}

function removePending(config) {
    if (!config) return // 防止 config 为 undefined

    const pendingKey = getPendingKey(config)
    if (pendingMap.has(pendingKey)) {
        pendingMap.delete(pendingKey)
    }
}

export const PendingQueen = { getPendingKey, addPending, removePending }
