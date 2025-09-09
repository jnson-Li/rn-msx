import axios from 'axios'

import { PendingQueen } from './pending-queen'
import { handleResponseError } from '@/utils/handle-response-error'
import perf from '@react-native-firebase/perf'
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
            config.headers.Authorization =
                // 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhZGRyZXNzIjoiMkdUTVpMaEU0WHV0WXhxaWF3djdRblNMbVM3a2d2ZUdUMTN0OThQMnY3RTMiLCJjaGFpbiI6NTAxLCJleHAiOjE3NTYyODU2NjEsImlhdCI6MTc1NjE5OTI2MSwib3JpZ19pYXQiOjE3NTYxOTkyNjEsInVzZXJJZCI6MjM0fQ.3XmzUuXs5ZEksQLBQlaHVR5QpKMGRy0kgUJ6pvv2v-o'
            // 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhZGRyZXNzIjoiMkdUTVpMaEU0WHV0WXhxaWF3djdRblNMbVM3a2d2ZUdUMTN0OThQMnY3RTMiLCJjaGFwbiI6NTAxLCJleHAiOjE3NTM0NDAwMTksImlhdCI6MTc1MzM1MzYxOSwib3JpZ19pYXQiOjE3NTMzNTM2MTksInVzZXJJZCI6MjM0fQ.ndBiRq3T-VoCkFXU7FVTtyZ9SQSnt246Q2PGCKOSwHE'
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhZGRyZXNzIjoiQ2lWOFJvZmNTdFJQcnVQb0RwRGdLTkw4MW1aclkxMnlEc2lXUjZoMmQ3QWsiLCJjaGFwbiI6NTAxLCJleHAiOjE3NTY5NzgxNTEsImlhdCI6MTc1Njg5MTc1MSwib3JpZ19pYXQiOjE3NTY4OTE3NTEsInVzZXJJZCI6MjEwfQ.it-u0_ZV0gWgZmeZcsGL1VdOE-ubzB0QsECpBtVRRe0'
            // } catch (error) {
            //     config.headers['Authorization'] = ''
            // }
            PendingQueen.addPending(config)
            await httpMetric.start()

            // console.log(`
            //     >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>Response Begin>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>\n
            //     [request] - ${config.url} \n
            //     [request Data] - ${JSON.stringify(config.data)}\n

            //     <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<End<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<\n
            //     `)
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
            // console.warn('[ httpMetric ] >', httpMetric)
            // console.log(`
            //     >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>Response Begin>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>\n
            //     [request] - ${response.config.url} \n
            //     [request Data] - ${response.config.data}\n
    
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
                }
            }
        } finally {
        }
    },
    async (error) => {
        // 接口报错
        // PendingQueen.removePending(error)
        try {
            if (axios.isCancel(error)) {
                console.log('请求被取消:', error.message)
                // 返回一个空的响应，避免进入错误处理
                return new Promise(() => {}) // 返回一个永远不resolve的Promise
            }

            // 对于其他错误，检查是否有config
            if (error.config) {
                // Request failed, e.g. HTTP code 500
                const { httpMetric } = error.config.metadata

                // add any extra metric attributes if needed
                // httpMetric.putAttribute('userId', '12345678');

                httpMetric.setHttpResponseCode(error.response.status)
                httpMetric.setResponseContentType(error.response.headers['content-type'])
                await httpMetric.stop()
                PendingQueen.removePending(error.config)
            }
        } finally {
            // Ensure failed requests throw after interception
            // return handleResponseError(error)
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
