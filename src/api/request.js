import axios from 'axios'
import CryptoJS from 'crypto-js'
import store from '@/store' // 导入 store 实例
import { PendingQueen } from './pendingQueen'

let service = axios.create({
    baseURL: '',
    timeout: 25000,
})
// 请求拦截器
service.interceptors.request.use(
    (config) => {
        config.url = import.meta.env.DEV ? config.url : replaceUrl(config.url)
        config.headers['my-stonks-lang'] = localStorage.getItem('i18nextLng') || 'en'
        try {
            config.headers['Authorization'] =
                store.getState().auth.token ||
                JSON.parse(JSON.parse(localStorage.getItem('persist:root'))?.auth)?.token ||
                ''
        } catch (error) {
            config.headers['Authorization'] = ''
        }
        PendingQueen.addPending(config)
        return config
    },
    (error) => {
        Promise.reject(error)
    }
)
function replaceUrl(configUrl) {
    if (configUrl.includes('geckoterminal')) {
        return configUrl
    } else if (configUrl.includes('/api')) {
        configUrl = configUrl.replace('/api', `${import.meta.env.VITE_API_PATH}/api/v1`)
        return configUrl
    } else {
        return configUrl
    }
}
//响应拦截器
service.interceptors.response.use(
    async (response) => {
        PendingQueen.removePending(response.config)

        return response.data
    },
    (error) => {
        PendingQueen.removePending(error.config)
        return Promise.reject(error)
    }
)



export default service
