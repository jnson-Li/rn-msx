import 'react-native-get-random-values'
import { v4 } from 'uuid'
import * as Device from 'expo-device'
import { Platform } from 'react-native'
import pkg from '../../package.json'

const APP_UA_NAME = 'MSX'

/**
 * HTTP 头只能放 ISO-8859-1；Android 的 Device.deviceName 是用户自己起的名字，
 * 中文/emoji 很常见。不清洗的话 WebView 里 setRequestHeader 会抛 ByteString 错误，
 * my-stonks-device-id 直接发不出去，正式环境 Cloudflare 就会回 403。
 */
const toHeaderSafe = (value) => String(value ?? '').replace(/[^\x20-\x7E]/g, '') || 'unknown'

const getDeviceId = () => {
    if (Platform.OS === 'android') {
        return `${toHeaderSafe(Device.brand)}_${toHeaderSafe(Device.deviceName)}:${v4()}`
    } else {
        return `${toHeaderSafe(Device.brand)}_${toHeaderSafe(Device.modelName)}:${v4()}`
    }
}

/**
 * API / WebView 统一 UA：
 * iOS     → MSX/iOS25.2/1.5.3
 * Android → MSX/Android19/1.5.3（系统版本为 API Level）
 */
export const getAppUserAgent = () => {
    const appVersion = pkg.version || ''
    if (Platform.OS === 'ios') {
        const systemVersion = String(Platform.Version ?? '')
        return `${APP_UA_NAME}/iOS${systemVersion}/${appVersion}`
    }
    if (Platform.OS === 'android') {
        const apiLevel = String(Platform.Version ?? '')
        return `${APP_UA_NAME}/Android${apiLevel}/${appVersion}`
    }
    return `${APP_UA_NAME}/${Platform.OS}/${appVersion}`
}

export const getDeviceInfo = (platform) => {
    return {
        'User-Agent': getAppUserAgent(),
        'my-stonks-channel': 'appstore', // appstore, googleplay
        'my-stonks-version': pkg.version, // 版本号
        'my-stonks-platform': platform || Platform.OS, // ios,web
        'my-stonks-device-id': getDeviceId(), // 设备ID
    }
}

/** Android：小米系（含 Redmi/POCO）与一加，部分机型 WebView 弹窗输入易被键盘遮挡，需 RN 侧顶起底部 */
const WEBVIEW_KEYBOARD_PAD_BRAND = /xiaomi|redmi|poco|oneplus/i

export function isAndroidXiaomiOrOnePlusWebViewKeyboardPad() {
    if (Platform.OS !== 'android') return false
    return WEBVIEW_KEYBOARD_PAD_BRAND.test(Device.brand ?? '')
}
