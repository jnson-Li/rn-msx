import axios from 'axios'

import { PendingQueen } from './pending-queen'
import { handleResponseError } from '@/utils/handle-response-error'
import perf from '@react-native-firebase/perf'
const apiUrl = process.env.EXPO_PUBLIC_VITE_API_PATH
const CancelToken = axios.CancelToken
const source = CancelToken.source()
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
                // 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhZGRyZXNzIjoiQ2lWOFJvZmNTdFJQcnVQb0RwRGdLTkw4MW1aclkxMnlEc2lXUjZoMmQ3QWsiLCJjaGFpbiI6NTAxLCJleHAiOjE3NTIwMjYyMzUsImlhdCI6MTc1MTkzOTgzNSwib3JpZ19pYXQiOjE3NTE5Mzk4MzUsInVzZXJJZCI6MjEwfQ.NCZJ-b2-VGAD-Nfa5NldV3ClwW6NzaysTEgqFbuJ6tA'
                // 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhZGRyZXNzIjoiMkdUTVpMaEU0WHV0WXhxaWF3djdRblNMbVM3a2d2ZUdUMTN0OThQMnY3RTMiLCJjaGFpbiI6NTAxLCJleHAiOjE3NTI3MjM3NzMsImlhdCI6MTc1MjYzNzM3Mywib3JpZ19pYXQiOjE3NTI2MzczNzMsInVzZXJJZCI6MjM0fQ.dVYtqbNBb_1q5Oip3Rln-pn74zWfgE5h_qXoopxrMLQ'
                // 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhZGRyZXNzIjoiMHhhNjFlZjhkZTYwNjA3ZmY1MjhhM2VhMzIzY2E3MmMzNGUzNTBiYzYxIiwiY2hhaW4iOjg0NTMsImV4cCI6MTc1MzMzODk2NiwiaWF0IjoxNzUzMjUyNTY2LCJvcmlnX2lhdCI6MTc1MzI1MjU2NiwidXNlcklkIjoyNDF9.44QR3_jCR56ACzivraAgppp2ECXjVQGSHzFTeXvGd0A'
                'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhZGRyZXNzIjoiQ2lWOFJvZmNTdFJQcnVQb0RwRGdLTkw4MW1aclkxMnlEc2lXUjZoMmQ3QWsiLCJjaGFpbiI6NTAxLCJleHAiOjE3NTI4MDMwMzksImlhdCI6MTc1MjcxNjYzOSwib3JpZ19pYXQiOjE3NTI3MTY2MzksInVzZXJJZCI6MjEwfQ.K3GIfNqUHyyDeuEvpFXv3oN0Whw2M56hEZlvzDQFHrg'
            // 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhZGRyZXNzIjoiMkdUTVpMaEU0WHV0WXhxaWF3djdRblNMbVM3a2d2ZUdUMTN0OThQMnY3RTMiLCJjaGFpbiI6NTAxLCJleHAiOjE3NTM0NDAwMTksImlhdCI6MTc1MzM1MzYxOSwib3JpZ19pYXQiOjE3NTMzNTM2MTksInVzZXJJZCI6MjM0fQ.ndBiRq3T-VoCkFXU7FVTtyZ9SQSnt246Q2PGCKOSwHE'
            // } catch (error) {
            //     config.headers['Authorization'] = ''
            // }
            PendingQueen.addPending(config)
            await httpMetric.start()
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
            PendingQueen.removePending(response.config)

            const { httpMetric } = response.config.metadata
            const { status, data } = response
            console.log(`
            >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>Response Begin>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>\n
            [request] - ${response.config.url} \n
            [request Data] - ${response.config.data}\n
          
            <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<End<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<\n
            `)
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
                    return handleResponseError({
                        code,
                        message: msg || '业务错误',
                        raw: data,
                        url: response.config.url,
                    })
                }
            }
            httpMetric.setHttpResponseCode(response.status)
            httpMetric.setResponseContentType(response.headers['content-type'])
            await httpMetric.stop()
        } finally {
        }
    },
    async (error) => {
        // 接口报错
        // PendingQueen.removePending(error)
        try {
            // Request failed, e.g. HTTP code 500
            PendingQueen.removePending(error.config)
            const { httpMetric } = error.config.metadata

            // add any extra metric attributes if needed
            // httpMetric.putAttribute('userId', '12345678');

            httpMetric.setHttpResponseCode(error.response.status)
            httpMetric.setResponseContentType(error.response.headers['content-type'])
            await httpMetric.stop()
        } finally {
            // Ensure failed requests throw after interception
            return handleResponseError(error)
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
