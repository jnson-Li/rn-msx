import axios from 'axios'

import { PendingQueen } from './pending-queen'
import { handleResponseError } from '@/utils/handle-response-error'
import perf from '@react-native-firebase/perf'
import AsyncStorage from '@react-native-async-storage/async-storage'

const apiUrl = process.env.EXPO_PUBLIC_VITE_API_PATH
let service = axios.create({
    baseURL: apiUrl,
    timeout: 25000,
})
// 请求拦截器
service.interceptors.request.use(
    async (config) => {
        // config.url = import.meta.env.DEV ? config.url : replaceUrl(config.url)
        // config.headers['my-stonks-lang'] = localStorage.getItem('i18nextLng') || 'en'

        try {
            const httpMetric = perf().newHttpMetric(config.url, config.method.toUpperCase())
            config.metadata = { httpMetric }
            const token = await AsyncStorage.getItem('token')
            console.log('[ 有token么 ] >', token)
            if (token !== null) {
                config.headers.Authorization = token
            }
            PendingQueen.addPending(config)
            await httpMetric.start()

            console.log(`
                >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>Response Begin>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>\n
                [请求url] - ${config.url} \n
                [请求参数] - ${config.data}\n

                <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<End<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<\n
                `)
            console.log('[ config ] >', config)
        } catch (error) {
            config.headers['Authorization'] = ''
        } finally {
            return config
        }
    },
    (error) => {
        Promise.reject(error)
    },
)
// function replaceUrl(configUrl) {
//     if (configUrl.includes('geckoterminal')) {
//         return configUrl
//     } else if (configUrl.includes('/api')) {
//         configUrl = configUrl.replace('/api', `${import.meta.env.VITE_API_PATH}/api/v1`)
//         return configUrl
//     } else {
//         return configUrl
//     }
// }
//响应拦截器
service.interceptors.response.use(
    async (response) => {
        try {
            const { httpMetric } = response.config.metadata
            const { status, data } = response
            console.log(`
                >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>Response Begin>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>\n
                [响应url] - ${response.config.url} \n
                [response.config.data] - ${response.config.data}\n
                [响应数据] - ${response.data}\n
    
            //     <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<End<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<\n
            //     `)
            httpMetric.setHttpResponseCode(response.status)
            httpMetric.setResponseContentType(response.headers['content-type'])
            await httpMetric.stop()
            PendingQueen.removePending(response.config)
            if (status === 200 && data && typeof data === 'object') {
                let { code, msg, data: responseData } = data
                responseData = data?.data ?? {}
                if (code === 0) {
                    return {
                        data: responseData,
                        extra: {
                            code,
                            msg,
                            raw: data,
                        },
                    }
                } else {
                    // 业务报错
                    // return handleResponseError({
                    //     code,
                    //     message: msg || '业务错误',
                    //     raw: data,
                    //     url: response.config.url,
                    // })
                    return Promise.reject({
                        code,
                        message: msg || '业务错误',
                        raw: data,
                        url: response.config.url,
                    })
                }
            }
        } finally {
        }
    },

    async (error) => {
        try {
            if (axios.isCancel(error)) {
                console.log('请求被取消:', error.message)
                return new Promise(() => {})
            }

            return Promise.reject(error)

            // throw error
        } catch (innerError) {
            // 这里可以处理try块中可能出现的其他错误
            console.error('处理错误时发生异常:', innerError)
            throw innerError
        } finally {
            // finally块中的代码无论try/catch结果如何都会执行
            if (error.config) {
                const { httpMetric } = error.config.metadata
                try {
                    // 设置响应信息
                    if (error.response) {
                        httpMetric.setHttpResponseCode(error.response.status)
                        httpMetric.setResponseContentType(error.response.headers['content-type'])
                    }
                    await httpMetric.stop()
                    PendingQueen.removePending(error.config)
                } catch (metricError) {
                    console.warn('记录性能指标时出错:', metricError)
                }
            }
        }
    },
)

export const Get = (url, params) => {
    return service.get(url, params)
}

export const Post = (url, data) => {
    return service.post(url, data)
}

export default service
