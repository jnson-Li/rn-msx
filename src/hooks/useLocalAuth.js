import { useCallback, useEffect, useState, useContext } from 'react'
import * as LocalAuthentication from 'expo-local-authentication'
import { Platform } from 'react-native'
import { setIsBiometricAvailable } from '@/store/slices/globleslices'
import * as Linking from 'expo-linking'
import { useSelector, useDispatch } from 'react-redux'
import { AlertContext } from '@/layout/AlertContext'

// export enum BiometricType {
//   unknow,
//   face,
//   fingerprint,
// }

export const useLocalAuth = () => {
    const dispatch = useDispatch()
    const { showAlert } = useContext(AlertContext)

    const [hasHardwareSupportVal, setHasHardwareSupportVal] = useState(false)
    const [isEnrolledVal, setIsEnrolledVal] = useState(false)
    const checkAvailability = useCallback(async () => {
        // 确定设备上是否提供面部或指纹扫描仪。
        const hasHardwareSupport = await LocalAuthentication.hasHardwareAsync()
        // 确定设备是否已保存指纹或面部数据以用于身份验证。
        const isEnrolled = await LocalAuthentication.isEnrolledAsync()
        dispatch(setIsBiometricAvailable(hasHardwareSupport && isEnrolled))
        setHasHardwareSupportVal(hasHardwareSupport)
        setIsEnrolledVal(isEnrolled)
        // if (hasHardwareSupport && isEnrolled) {
        // checking if biometry is available 确定设备上可用的身份验证类型。
        // const supportedLocalAuthTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();
        // check whether faceId or fingerprint supported.
        // const isFaceIdSupport = supportedLocalAuthTypes.some((type) => type == 2);

        // setSupportedBiometricType(isFaceIdSupport ? BiometricType.face : BiometricType.fingerprint);
        // }
    }, [])

    useEffect(() => {
        checkAvailability()
    }, [])

    // 尝试通过指纹/TouchID(或 FaceID,如果设备上可用）进行身份验证。
    const authentication = async (config) => {
        // 确定设备上是否提供面部或指纹扫描仪。
        const hasHardwareSupport = await LocalAuthentication.hasHardwareAsync()
        if (!hasHardwareSupport) {
            showAlert('没有指纹/TouchID', { type: 'error' })
            return Promise.reject({})
        }
        const result = await LocalAuthentication.authenticateAsync({
            disableDeviceFallback: Platform.OS === 'ios',
            fallbackLabel: '',
        })
        console.log('生物识别result', result)
        if (result && !result?.success) {
            if (result?.error === 'lockout') {
                showAlert('尝试次数过多，请稍后再试')
            }
            if (result?.error === 'not_enrolled') {
                showAlert('没有指纹/TouchID')
            }
            return Promise.reject({ ...result })
        }
        return Promise.resolve(result)
    }
    return { authentication, hasHardwareSupportVal, isEnrolledVal }
}
