import axios from 'axios'
// import CryptoJS from 'crypto-js'
// import store from '@/store' // 导入 store 实例
import { PendingQueen } from './pending-queen'
import { ENV } from '../utils/constants'

// console.log('ENV环境变量url', ENV.baseUrl)
// console.log('token', user.token)

let service = axios.create({
    baseURL: 'https://test.test9527.xyz',
    timeout: 25000,
    headers: {
        'Content-Type': 'application/json',
    },
})
// 请求拦截器
service.interceptors.request.use(
    (config) => {
        // config.url = import.meta.env.DEV ? config.url : replaceUrl(config.url)
        // config.headers['my-stonks-lang'] = localStorage.getItem('i18nextLng') || 'en'
        // try {
        config.headers.Authorization =
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhZGRyZXNzIjoiR3N4ZnphQmVqU0Z2RVN3eW11aXNicTVOelRmQ2g2Rm5VQzFQQlpZa3puMm4iLCJjaGFpbiI6NTAxLCJleHAiOjE3NDk2MDg0NjgsImlhdCI6MTc0OTUyMjA2OCwib3JpZ19pYXQiOjE3NDk1MjIwNjgsInVzZXJJZCI6MTAxfQ.-gS-GevSITCYB0A4ogPio1yuTB7OdbxYeY7NUvJP4k0'
        // } catch (error) {
        //     config.headers['Authorization'] = ''
        // }
        PendingQueen.addPending(config)
        return config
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
        PendingQueen.removePending(response.config)
        if (response.status === 200) {
            return response.data
        }
        return response
    },
    (error) => {
        PendingQueen.removePending(error.config)
        return Promise.reject(error)
    },
)

export const Get = (url, params) => {
    return service.get(url, params)
}

export const Post = (url, data) => {
    return service.post(url, data)
}

export default service
