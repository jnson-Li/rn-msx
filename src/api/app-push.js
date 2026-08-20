import service from '@/api/request.js'

/**
 * 绑定推送设备
 * @param data {app_version:String, language:String, platform:String, registration_id:String}
 */
export const bindAppPushDevice = (data) => {
    return service({
        url: '/api/v1/app-push/device/bind',
        method: 'post',
        data,
    })
}

/**
 * 更新推送设备语言
 * @param data {language:String, registration_id:String}
 */
export const updateAppPushDeviceLanguage = (data) => {
    return service({
        url: '/api/v1/app-push/device/language',
        method: 'post',
        data,
    })
}

/**
 * 解绑推送设备
 * @param data {registration_id:String}
 * @param headers 可选，登出场景下 token 即将被清除，需显式携带 Authorization
 */
export const unbindAppPushDevice = (data, headers) => {
    return service({
        url: '/api/v1/api-push/device/unbind',
        method: 'post',
        data,
        headers,
    })
}
