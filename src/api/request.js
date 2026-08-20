import axios from 'axios'
import pkg from '../../package.json'
import { PendingQueen } from './pending-queen'
import { handleResponseError } from '@/utils/handle-response-error'
import { getDeviceInfo } from '@/utils/device-info'
// import perf from '@react-native-firebase/perf'

import AsyncStorage from '@react-native-async-storage/async-storage'
import {
    getActiveApiBaseURL,
    isApiTimeoutError,
    reportApiDomainTimeout,
    resetApiDomainTimeoutCount,
} from '@/api/api-domain-selector'
let service = axios.create({
    baseURL: '',
    timeout: 25000,
})

const BINARY_RESPONSE_TYPES = new Set(['arraybuffer', 'blob'])

function safeStringify(value) {
    try {
        return JSON.stringify(value, null, 2)
    } catch (error) {
        return String(value)
    }
}

function buildFullUrl(config = {}) {
    const base = config.baseURL || ''
    const url = config.url || ''
    return `${base}${url}`
}

function isBinaryResponse(response) {
    return BINARY_RESPONSE_TYPES.has(response?.config?.responseType)
}
// 请求拦截器

service.interceptors.request.use(
    async (config) => {
        try {
            config.baseURL = await getActiveApiBaseURL()
            config.headers = config.headers || {}
            // 不覆盖 headers 类型
            Object.assign(config.headers, getDeviceInfo())

            const rawLanguage = await AsyncStorage.getItem('language')
            const hasAuthTokenOverride = typeof config.authToken === 'string'
            const token = hasAuthTokenOverride
                ? config.authToken
                : await AsyncStorage.getItem('token')
            // authToken 仅供请求拦截器选择本次请求的凭证，不保留在 axios config 中。
            delete config.authToken

            const language = rawLanguage ? JSON.parse(rawLanguage) : { id: 'en', title: 'English' }
            // const httpMetric = perf().newHttpMetric(config.url, config.method.toUpperCase())
            // config.metadata = { httpMetric }
            if (language?.id) {
                config.headers['my-stonks-lang'] = language.id
            }
            if (token) {
                config.headers.Authorization = token
            } else if (hasAuthTokenOverride) {
                if (typeof config.headers.delete === 'function') {
                    config.headers.delete('Authorization')
                } else {
                    delete config.headers.Authorization
                }
            }
            // await httpMetric.start()

            // console.log(
            //     [
            //         '[HTTP Request]',
            //         `method: ${(config.method || 'get').toUpperCase()}`,
            //         `url: ${buildFullUrl(config)}`,
            //         `params: ${safeStringify(config.params ?? null)}`,
            //         `data: ${safeStringify(config.data ?? null)}`,
            //         `headers: ${safeStringify(config.headers ?? null)}`,
            //     ].join('\n'),
            // )
            PendingQueen.addPending(config)

            return config
        } catch (error) {
            console.error('[ interceptor error ]', error)
            if (config.headers) {
                delete config.headers.Authorization
            }
            return config
        }
    },
    (error) => Promise.reject(error),
)

//响应拦截器
service.interceptors.response.use(
    async (response) => {
        // const { httpMetric } = response.config.metadata
        const { status, data } = response
        resetApiDomainTimeoutCount(response.config?.baseURL)
        // console.log(
        //     [
        //         '[HTTP Response]',
        //         `status: ${status}`,
        //         `method: ${(response.config.method || 'get').toUpperCase()}`,
        //         `url: ${buildFullUrl(response.config)}`,
        //         `data: ${safeStringify(data?.data ?? null)}`,
        //     ].join('\n'),
        // )
        // httpMetric.setHttpResponseCode(response.status)
        // httpMetric.setResponseContentType(response.headers['content-type'])
        // await httpMetric.stop()
        PendingQueen.removePending(response.config)
        if (isBinaryResponse(response)) {
            return response
        }
        if (status === 200 && data && typeof data === 'object') {
            let { code, msg, data: responseData } = data
            responseData = data?.data ?? {}
            if (code === 401) {
                handleResponseError(data, response.config)
                return Promise.reject({
                    code,
                    message: msg,
                    raw: data,
                    isUnauthorized: true,
                })
            }
            return {
                data: responseData,
                extra: {
                    code,
                    msg,
                    raw: data,
                },
            }
        }
    },

    async (error) => {
        try {
            // console.log(
            //     [
            //         '[HTTP Error]',
            //         `method: ${(error?.config?.method || 'get').toUpperCase()}`,
            //         `url: ${buildFullUrl(error?.config)}`,
            //         `message: ${error?.message || 'Unknown error'}`,
            //         `response: ${safeStringify(error?.response?.data ?? null)}`,
            //     ].join('\n'),
            // )
            // console.error('[ 请求error ] >', error?.response)
            if (axios.isCancel(error)) {
                // console.log('请求被取消:', error.message)
                return new Promise(() => {})
            }

            if (isApiTimeoutError(error)) {
                reportApiDomainTimeout(error?.config?.baseURL)
            }

            // 这里捕捉到真正的 HTTP 401
            if (error?.response?.status === 401) {
                const responseData = error?.response?.data ?? {}
                handleResponseError(
                    {
                        code: 401,
                        msg: responseData?.msg || responseData?.message,
                        data: responseData,
                        response: error.response,
                    },
                    error.config,
                )
                return Promise.reject({
                    code: 401,
                    message: responseData?.msg || responseData?.message || error?.message,
                    raw: responseData,
                    isUnauthorized: true,
                })
            }

            return Promise.reject(error)
        } catch (innerError) {
            // 这里可以处理try块中可能出现的其他错误
            console.error('处理错误时发生异常:', innerError)
            throw innerError
        } finally {
            // finally块中的代码无论try/catch结果如何都会执行
            if (error.config) {
                //     const { httpMetric } = error.config.metadata
                //     try {
                //         // 设置响应信息
                //         if (error.response) {
                //             httpMetric.setHttpResponseCode(error.response.status)
                //             httpMetric.setResponseContentType(error.response.headers['content-type'])
                //         }
                //         await httpMetric.stop()
                PendingQueen.removePending(error.config)
                //     } catch (metricError) {
                //         console.warn('记录性能指标时出错:', metricError)
                //     }
            }
        }
    },
)

export default service
