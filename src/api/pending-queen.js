import axios, { AxiosRequestConfig } from 'axios'
const pendingMap = new Map()
pendingMap.clear() // 初始化清除所有请求

function getPendingKey(config) {
    let { data } = config
    const { url, params } = config

    if (typeof data === 'string') data = JSON.parse(data) // response里面返回的config.data是个字符串对象
    return [url, JSON.stringify(params), JSON.stringify(data?.body)].join('&')
}

function addPending(config) {
    const pendingKey = getPendingKey(config)
    // console.log('addPending', pendingKey)
    // 请求存在,根据时间间隔判断取消哪次请求
    if (pendingMap.has(pendingKey)) {
        const { timestamp, cancel } = pendingMap.get(pendingKey)
        // 上一个请求超过6秒,取消上一个请求, 否则取消这次请求
        if (new Date().getTime() - timestamp > 1000 * 3) {
            pendingMap.delete(pendingKey)
            // console.log('取消请求-上次', config.url)
            cancel(JSON.stringify(config))
        } else {
            config.cancelToken = new axios.CancelToken((cancel) => {
                // console.log('取消请求-当次', config.url)
                cancel(JSON.stringify(config))
            })
        }
    }
    if (!pendingMap.has(pendingKey)) {
        // 当前请求不存在,设置取消函数备用
        config.cancelToken = new axios.CancelToken((cancel) => {
            pendingMap.set(pendingKey, { cancel, timestamp: new Date().getTime() })
        })
    }
}

function removePending(response) {
    const pendingKey = getPendingKey(response.config)
    console.log(`
    >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>Response Begin>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>\n
    [request] - ${response.config.url} \n
    [request Data] - ${
        response.data?.code !== 0
            ? response.config.data
            : JSON.stringify(JSON.parse(response.config.data))
    }\n
    [response] - ${JSON.stringify(response.data)}\n
    <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<End<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<\n
    `)
    pendingMap.delete(pendingKey)
}

export const PendingQueen = { getPendingKey, addPending, removePending }
