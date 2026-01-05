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
        'my-stonks-channel': Platform.OS === 'android' ? 'googleplay' : 'appstore', // appstore, googleplay
        'my-stonks-version': pkg.version, // 版本号
        'my-stonks-platform': platform || Platform.OS, // ios,web
        'my-stonks-device-id': getDeviceId(), // 设备ID
    }
}
