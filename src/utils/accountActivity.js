import * as Device from 'expo-device'
import { Platform } from 'react-native'
import { appStore } from '@/store'
import { recordAccountActivity as recordAccountActivityApi } from '@/api/auth'

/**
 * 账户活动类型
 */
export const ActivityType = {
    PASSWORD_LOGIN_VERIFIED: 'password_login_verified',
    CHANGE_PASSWORD: 'change_password',
    BIND_2FA: 'bind_2fa',
    REBIND_2FA: 'rebind_2fa',
    UNBIND_2FA: 'unbind_2fa',
    SET_PHISHING_CODE: 'set_phishing_code',
    UPDATE_PHISHING_CODE: 'update_phishing_code',
}

/**
 * 获取设备名称
 */
function getDeviceName() {
    try {
        return [Device.deviceName, Device.modelName].filter(Boolean).join(' ') || ''
    } catch {
        return ''
    }
}

/**
 * 记录账户活动（公共方法）
 *
 * 从 Redux 中读取 /api/v1/xcard/user/v2/location 接口返回的地区信息，
 * 自动填充 city、country、login_ip，side 固定为 'app'。
 *
 * @param {string} type - 活动类型，使用 ActivityType 常量，如 ActivityType.PASSWORD_LOGIN_VERIFIED
 * @returns {Promise<void>}
 *
 * @example
 * import { recordAccountActivity, ActivityType } from '@/utils/accountActivity'
 * await recordAccountActivity(ActivityType.CHANGE_PASSWORD)
 */
export async function recordAccountActivity(type) {
    try {
        const state = appStore.getState()
        const regionData = state.appFlags?.regionLocationDetail || {}

        const params = {
            city: typeof regionData.city === 'string' ? regionData.city : '',
            country: typeof regionData.country === 'string' ? regionData.country : '',
            device_name: getDeviceName(),
            login_ip: typeof regionData.ipv4 === 'string' ? regionData.ipv4 : '',
            side: 'app',
            type,
        }

        await recordAccountActivityApi(params)
    } catch (error) {
        // 记录活动失败不影响主流程
        console.warn('[accountActivity] record failed:', error)
    }
}
