import axios from 'axios'

import { PendingQueen } from './pending-queen'
import { handleResponseError } from '@/utils/handle-response-error'
// import perf from '@react-native-firebase/perf'
import { emitter } from '@/utils/bus'

import AsyncStorage from '@react-native-async-storage/async-storage'
const apiUrl = process.env.EXPO_PUBLIC_VITE_API_PATH
let service = axios.create({
    baseURL: apiUrl,
    timeout: 25000,
})

// 请求拦截器
service.interceptors.request.use(
    async (config) => {
        try {
            const language = (await AsyncStorage.getItem('language')) || {
                id: 'en',
                title: 'English',
            }
            // console.log('[ language ] >>>>>>>>>>>>>>> 语言', language);

            // const httpMetric = perf().newHttpMetric(config.url, config.method.toUpperCase())
            // config.metadata = { httpMetric }
            const token = await AsyncStorage.getItem('token')
            // console.log('[ 有token么 ] >', token)

            if (language !== null) {
                config.headers['my-stonks-lang'] = language.id
            }

            if (token !== null) {
                config.headers.Authorization = token
            }
            PendingQueen.addPending(config)
            // await httpMetric.start()

            // console.log(`
            //     >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>Response Begin>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>\n
            //     [请求url] - ${config.url} \n
            //     [请求参数] - ${JSON.stringify(config.data)}\n
            //     <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<End<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<\n
            //     `)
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

//响应拦截器
service.interceptors.response.use(
    async (response) => {
        try {
            // const { httpMetric } = response.config.metadata
            const { status, data } = response
            // console.log(`
            //     >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>Response Begin>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>\n
            //     [响应url] - ${response.config.url} \n
            //     [response.config.data] - ${response.config.data}\n
            //     [响应数据] - ${JSON.stringify(response.data.code)}\n
            //    <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<End<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<\n
            //     `)
            // httpMetric.setHttpResponseCode(response.status)
            // httpMetric.setResponseContentType(response.headers['content-type'])
            // await httpMetric.stop()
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
                } else if (code === 401 || code === 4000) {
                    emitter.emit('logOut')
                    handleResponseError(data)
                } else {
                    return {
                        data: responseData,
                        extra: {
                            code,
                            msg,
                            raw: data,
                        },
                    }
                }
            }
        } catch (error) {
            return Promise.reject(error)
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

export const Get = (url, params) => {
    return service.get(url, params)
}

export const Post = (url, data) => {
    return service.post(url, data)
}

export default service
