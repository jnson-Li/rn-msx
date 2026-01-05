import axios from 'axios'
import pkg from '../../package.json'
import { PendingQueen } from './pending-queen'
import { handleResponseError } from '@/utils/handle-response-error'
import { Platform } from 'react-native'

// import perf from '@react-native-firebase/perf'
import { emitter } from '@/utils/bus'
import 'react-native-get-random-values'
import { v4 } from 'uuid'
import * as Device from 'expo-device'
import AsyncStorage from '@react-native-async-storage/async-storage'
const apiUrl = process.env.EXPO_PUBLIC_VITE_API_PATH

const getDeviceId = () => {
    if (Platform.OS === 'android') {
        return `${Device.brand}_${Device.deviceName}:${v4()}`
    } else {
        return `${Device.brand}_${Device.modelName}:${v4()}`
    }
}
let service = axios.create({
    baseURL: apiUrl,
    timeout: 25000,
    headers: {
        'my-stonks-channel': Platform.OS === 'android' ? 'googleplay' : 'appstore', // appstore, googleplay ,
        channel: 'appstore',
        'my-stonks-version': pkg.version, // 版本号
        'my-stonks-platform': 'ios', // ios,web
        'my-stonks-device-id': getDeviceId(), // 设备ID
    },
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

            console.log(`
                >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>Response Begin>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>\n
                [请求url] - ${config.url} \n
                [请求参数] - ${JSON.stringify(config.data)}\n
                <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<End<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<\n
                `)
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
        // const { httpMetric } = response.config.metadata
        const { status, data } = response
        // console.log(`
        //     >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>Response Begin>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>\n
        //     [响应url] - ${response.config.url} \n
        //     [response.config.data] - ${JSON.stringify(response.config)}\n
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
            if (code === 401) {
                emitter.emit('logOut')
                handleResponseError(data)
                return new Promise(() => {})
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
            // console.error('[ 请求error ] >', error?.response)
            if (axios.isCancel(error)) {
                console.log('请求被取消:', error.message)
                return new Promise(() => {})
            }

            // 这里捕捉到真正的 HTTP 401
            if (error?.response?.status === 401) {
                emitter.emit('logOut')
                // handleResponseError(data)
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

export default service
