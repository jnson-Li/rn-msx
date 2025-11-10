import React, { useEffect } from 'react'
import { useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native'
import { Camera, useCameraDevice, useCameraPermission, useCodeScanner } from 'react-native-vision-camera'


// 无相机设备错误组件
function NoCameraDeviceError() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>相机设备不可用</Text>
      <Text style={styles.description}>
        您的设备没有可用的相机
      </Text>
    </View>
  )
}

// 主要扫描组件
export default function ScreenQrcode() {
  const device = useCameraDevice('back')
  const { hasPermission, requestPermission } = useCameraPermission()
  const [scannedCode, setScannedCode] = useState(null)
  const [isScanning, setIsScanning] = useState(true)
  const [cameraActive, setCameraActive] = useState(true)

  // 首次加载时请求权限
  useEffect(() => {
    if (!hasPermission) {
      requestPermission()
    }
  }, [hasPermission])

  const codeScanner = useCodeScanner({
    codeTypes: ['qr'],
    onCodeScanned: (codes) => {
      if (codes.length > 0 && isScanning && cameraActive) {
        const code = codes[0].value
        setScannedCode(code)
        setIsScanning(false)
        // code 为扫描后的结果

      }
    }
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

      {/* 扫描框 */}
      <View style={styles.overlay}>
        <View style={styles.scanBox} />
        <Text style={styles.scanText}>将二维码放在框内扫描</Text>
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
    padding: 20
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000'
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333'
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center'
  },
  button: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 8
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600'
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none'
  },
  scanBox: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: '#00FF00',
    borderRadius: 10,
    backgroundColor: 'transparent'
  },
  scanText: {
    marginTop: 20,
    color: '#fff',
    fontSize: 14,
    textAlign: 'center'
  },
})