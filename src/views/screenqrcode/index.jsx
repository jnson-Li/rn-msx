import React, { useEffect } from 'react'
import { useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import {
    Camera,
    useCameraDevice,
    useCameraPermission,
    useCodeScanner,
} from 'react-native-vision-camera'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import BackIcon from '@/assets/icon/BackIcon'
// 无相机设备错误组件
function NoCameraDeviceError() {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>相机设备不可用</Text>
            <Text style={styles.description}>您的设备没有可用的相机</Text>
        </View>
    )
}

// 主要扫描组件
export default function ScreenQrcode({ navigation, route }) {
    const device = useCameraDevice('back')
    const { hasPermission, requestPermission } = useCameraPermission()
    const [isScanning, setIsScanning] = useState(true)
    const [cameraActive, setCameraActive] = useState(false)
    const { t } = useTranslation()
    const insets = useSafeAreaInsets()
    // 首次加载时请求权限
    useEffect(() => {
        const initializeCamera = async () => {
            if (!hasPermission) {
                const granted = await requestPermission()
                if (granted) {
                    setCameraActive(true)
                } else {
                    // 处理权限被拒绝的情况
                    console.warn('Camera permission denied')
                }
            } else {
                setCameraActive(true)
            }
        }

        initializeCamera()
    }, [hasPermission, requestPermission])

    const codeScanner = useCodeScanner({
        codeTypes: ['qr'],
        onCodeScanned: (codes) => {
            if (codes.length > 0 && isScanning && cameraActive) {
                const scannedValue = codes[0].value
                // 停止扫描
                setIsScanning(false)
                setCameraActive(false)

                // 调用回调函数并返回
                if (route.params?.onScanComplete) {
                    route.params.onScanComplete(scannedValue)
                }
                navigation.goBack()
            }
        },
    })

    if (device == null) return <NoCameraDeviceError />

    return (
        <View style={styles.cameraContainer}>
            {cameraActive && (
                <Camera
                    style={StyleSheet.absoluteFill}
                    device={device}
                    isActive={cameraActive}
                    codeScanner={codeScanner}
                />
            )}
            {/* 添加返回按钮 */}
            <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={{
                    paddingTop: insets.top,
                    paddingLeft: 18,
                    justifyContent: 'center',
                }}
            >
                <BackIcon fill="#fff" />
            </TouchableOpacity>
            {/*     扫描框 */}
            <View style={styles.overlay}>
                <View style={styles.scanBox} />
                <Text style={styles.scanText}>{t('account_asset_scan_qr_code')}</Text>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
        padding: 20,
    },
    cameraContainer: {
        flex: 1,
        // backgroundColor: 'red',
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 10,
        color: '#333',
    },
    description: {
        fontSize: 14,
        color: '#666',
        marginBottom: 20,
        textAlign: 'center',
    },
    button: {
        backgroundColor: '#007AFF',
        paddingVertical: 12,
        paddingHorizontal: 30,
        borderRadius: 8,
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        pointerEvents: 'none',
    },
    scanBox: {
        width: 250,
        height: 250,
        borderWidth: 2,
        borderColor: '#00FF00',
        borderRadius: 10,
        backgroundColor: 'transparent',
    },
    scanText: {
        marginTop: 20,
        color: '#fff',
        fontSize: 14,
        textAlign: 'center',
    },
})
