import 'react-native-get-random-values'
import { v4 } from 'uuid'
import * as Device from 'expo-device'
import { Platform } from 'react-native'
import pkg from '../../package.json'

const getDeviceId = () => {
    if (Platform.OS === 'android') {
        return `${Device.brand}_${Device.deviceName}:${v4()}`
    } else {
        return `${Device.brand}_${Device.modelName}:${v4()}`
    }
}

export const getDeviceInfo = (platform) => {
    return {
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
