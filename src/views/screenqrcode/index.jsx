import React, { useEffect } from 'react'
import { useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Linking, Platform } from 'react-native'
import {
    Camera,
    useCameraDevice,
    useCameraPermission,
    useCodeScanner,
} from 'react-native-vision-camera'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Button from '@/components/Button'
import BackIcon from '@/assets/icon/BackIcon'

// 无相机设备错误组件
function NoCameraDeviceError({ t }) {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>{t('camera_device_unavailable')}</Text>
            <Text style={styles.description}>{t('camera_device_description')}</Text>
        </View>
    )
}

// 相机权限被拒绝组件
function PermissionDenied({ onRetry, onOpenSettings, t }) {
    // const { t } = useTranslation()

    return (
        <View style={styles.permissionContainer}>
            <View style={styles.permissionContent}>
                <View style={styles.permissionIcon}>
                    <Text style={styles.permissionIconText}>📷</Text>
                </View>
                <Text style={styles.permissionTitle}>{t('camera_permission_required')}</Text>
                <Text style={styles.permissionDescription}>
                    {t('camera_permission_description')}
                </Text>

                <View style={styles.permissionButtons}>
                    <Button
                        type="black"
                        title={t('camera_permission_open_settings')}
                        isOutline
                        borderRadius={8}
                        fontColor="--bg-color"
                        onPress={onOpenSettings}
                    />
                    {/* <TouchableOpacity
                        style={[styles.permissionButton, styles.retryButton]}
                        onPress={onRetry}
                    >
                        <Text style={[styles.permissionButtonText, styles.retryButtonText]}>
                            重新请求权限
                        </Text>
                    </TouchableOpacity> */}
                    {/* 
                    <TouchableOpacity
                        style={[styles.permissionButton, styles.settingsButton]}
                        onPress={onOpenSettings}
                    >
                        <Text style={[styles.permissionButtonText, styles.settingsButtonText]}>
                            去设置中开启
                        </Text>
                    </TouchableOpacity> */}
                </View>
            </View>
        </View>
    )
}

// 主要扫描组件
export default function ScreenQrcode({ navigation, route }) {
    const device = useCameraDevice('back')
    const { hasPermission, requestPermission } = useCameraPermission()
    const [isScanning, setIsScanning] = useState(true)
    const [cameraActive, setCameraActive] = useState(false)
    const [permissionDenied, setPermissionDenied] = useState(false)
    const { t } = useTranslation()
    const insets = useSafeAreaInsets()

    // 请求权限
    const handleRequestPermission = async () => {
        setPermissionDenied(false)
        const granted = await requestPermission()
        if (granted) {
            setCameraActive(true)
        } else {
            setPermissionDenied(true)
            setCameraActive(false)
        }
    }

    // 打开系统设置
    const openAppSettings = async () => {
        if (Platform.OS === 'ios') {
            Linking.openURL('app-settings:')
        } else {
            Linking.openSettings()
        }
    }

    // 首次加载时请求权限
    useEffect(() => {
        const initializeCamera = async () => {
            if (!hasPermission) {
                const granted = await requestPermission()
                if (granted) {
                    setCameraActive(true)
                } else {
                    setPermissionDenied(true)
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

    // 如果没有权限且被拒绝，显示权限拒绝UI
    if (!hasPermission && permissionDenied) {
        return (
            <View style={styles.cameraContainer}>
                {/* 返回按钮 */}
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={{
                        position: 'absolute',
                        top: insets.top,
                        left: 18,
                        zIndex: 10,
                        padding: 10,
                    }}
                >
                    <BackIcon fill="#000" />
                </TouchableOpacity>

                <PermissionDenied
                    onRetry={handleRequestPermission}
                    onOpenSettings={openAppSettings}
                    t={t}
                />
            </View>
        )
    }

    if (device == null) return <NoCameraDeviceError t={t} />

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
                    position: 'absolute',
                    top: insets.top,
                    left: 18,
                    zIndex: 10,
                    padding: 10,
                }}
            >
                <BackIcon fill="#fff" />
            </TouchableOpacity>
            {/* 扫描框 */}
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
        backgroundColor: '#fff',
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
    // 权限拒绝相关样式
    permissionContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff',
        paddingHorizontal: 24,
    },
    permissionContent: {
        alignItems: 'center',
        width: '100%',
    },
    permissionIcon: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#F0F0F0',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    permissionIconText: {
        fontSize: 40,
    },
    permissionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 12,
        textAlign: 'center',
    },
    permissionDescription: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 32,
    },
    permissionButtons: {
        width: '100%',
        gap: 12,
    },
    permissionButton: {
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    retryButton: {
        backgroundColor: '#007AFF',
    },
    settingsButton: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: '#007AFF',
    },
    permissionButtonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    retryButtonText: {
        color: '#fff',
    },
    settingsButtonText: {
        color: '#007AFF',
    },
})
