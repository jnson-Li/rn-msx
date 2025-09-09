import axios, { AxiosRequestConfig } from 'axios'
const CancelToken = axios.CancelToken
const source = CancelToken.source()
const pendingMap = new Map()
pendingMap.clear() // 初始化清除所有请求

const getPendingKey = (config) => {
    if (!config) return ''
    return `${config.method}-${config.url}-${JSON.stringify({
        params: config.params,
        data: config.data,
    })}`
}

export const addPending = async (config) => {
    // config.cancelToken = source.token
    const pendingKey = getPendingKey(config)
    // console.log('addPending', config)
    // 请求存在,根据时间间隔判断取消哪次请求
    if (pendingMap.has(pendingKey)) {
        const { timestamp, cancel } = pendingMap.get(pendingKey)
        if (new Date().getTime() - timestamp > 1000 * 3) {
            cancel('请求存在，重新请求')
            pendingMap.delete(pendingKey)
        } else {
            // console.warn('[ 取消请求 ] >', config.url)
            // source.cancel('请求重复，已取消')
            // 取消当前新请求（重复请求）
            // config.cancelToken = new axios.CancelToken((cancel) => {
            //     cancel('请求重复，已取消')
            // })
            return // 直接返回，不添加到 pendingMap
        }
    }
    // 为当前请求添加取消令牌
    config.cancelToken = new axios.CancelToken((cancel) => {
        if (!pendingMap.has(pendingKey)) {
            pendingMap.set(pendingKey, {
                cancel,
                timestamp: new Date().getTime(),
            })
        }
    })
    // if (!pendingMap.has(pendingKey)) {
    //     // 当前请求不存在,设置取消函数备用
    //     config.cancelToken = new axios.CancelToken((cancel) => {
    //         pendingMap.set(pendingKey, { cancel, timestamp: new Date().getTime() })
    //     })
    // }
}

export const removePending = (config) => {
    if (!config) return

    const pendingKey = getPendingKey(config)
    if (pendingMap.has(pendingKey)) {
        pendingMap.delete(pendingKey)
    }
}

// 取消所有pending的请求
export const cancelAllPending = () => {
    for (const [key, { cancel }] of pendingMap.entries()) {
        cancel('手动取消所有请求')
        pendingMap.delete(key)
    }
}

export const PendingQueen = { getPendingKey, addPending, removePending }
