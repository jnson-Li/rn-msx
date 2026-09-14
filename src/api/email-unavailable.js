/**
 * Email-unavailable self-serve rebind APIs.
 *
 * Method 2/3 (Passkey combos) are not wired this release — verify always sends valid_type=1.
 * Re-enable when ENABLE_VERIFY_METHOD_SWITCH is turned back on.
 */
import { Platform } from 'react-native'
import * as Device from 'expo-device'
import { v4 } from 'uuid'
import service from '@/api/request'

let cachedDeviceId = null

/** Stable device fields for verify body within this JS runtime. */
export const getEmailChangeDevicePayload = () => {
    if (!cachedDeviceId) {
        const brand = Device.brand || 'unknown'
        const model =
            Platform.OS === 'android'
                ? Device.deviceName || Device.modelName || 'unknown'
                : Device.modelName || 'unknown'
        cachedDeviceId = `${brand}_${model}:${v4()}`
    }

    return {
        deviceId: cachedDeviceId,
        deviceName: Device.deviceName || Device.modelName || 'unknown',
        deviceType: Platform.OS,
    }
}

/**
 * Gate: whether the account can self-serve change email + available methods.
 * @param {{ email: string }} data
 */
export const canChangeEmail = (data) => {
    return service({
        url: '/api/v1/admin/email-change/can-change',
        method: 'POST',
        data: { email: data?.email },
        // Unauthenticated recovery — do not attach a stale login token.
        authToken: '',
    })
}

/**
 * Identity verify (password + GA). Returns change_email_token payload.
 * @param {{
 *   email: string,
 *   Password: string,
 *   googleCode: string,
 *   deviceId?: string,
 *   deviceName?: string,
 *   deviceType?: string,
 * }} data
 * @param {{ validType?: number|string }} [options]
 */
export const verifyEmailChange = (data, options = {}) => {
    const device = getEmailChangeDevicePayload()
    const validType = options.validType ?? 1

    return service({
        url: '/api/v1/admin/email-change/verify',
        method: 'POST',
        headers: {
            valid_type: String(validType),
        },
        data: {
            email: data?.email,
            deviceId: data?.deviceId || device.deviceId,
            deviceName: data?.deviceName || device.deviceName,
            deviceType: data?.deviceType || device.deviceType,
            googleCode: data?.googleCode,
            Password: data?.Password,
        },
        authToken: '',
    })
}

/**
 * Submit new email + code. Backend verifies the email code.
 * @param {{ email: string, emailCode: string }} data
 * @param {string} changeEmailToken — from verify `data.token`
 */
export const changeEmail = (data, changeEmailToken) => {
    return service({
        url: '/api/v1/admin/email-change/change',
        method: 'POST',
        headers: {
            'change-email-token': changeEmailToken || '',
        },
        data: {
            email: data?.email,
            emailCode: data?.emailCode,
        },
        authToken: '',
    })
}
