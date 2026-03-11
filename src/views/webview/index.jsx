import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { ToastAndroid, Animated, Button, Platform, StyleSheet, Text, View } from 'react-native'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import { WebView } from 'react-native-webview'
import { setTheme, setFollowTheSystem, setLanguage } from '@/store/slices/userslices'
import { getDeviceInfo } from '../../utils/device-info'
import SafeArealayout from '@/layout/safe-area-layout'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as MediaLibrary from 'expo-media-library'
import * as FileSystemLegacy from 'expo-file-system/legacy'
import { Alert } from 'react-native'
import pkg from '../../../package.json'
function MsxWebView({ setIsAppReady }) {
    const webViewRef = useRef(null)
    const { theme, followTheSystem } = useSelector((state) => state.user)
    const dispatch = useDispatch()
    const [loading, setLoading] = useState(false)
    const { t, i18n } = useTranslation()
    const insets = useSafeAreaInsets()
    const headers = getDeviceInfo()
    const injectedJavaScript = useMemo(
        () => `
    (function () {
      window.__MSX_HEADERS__ = ${JSON.stringify(headers)};
      window.__MSX_LOCALES__ = { version: '${pkg.version}', theme: '${theme}', language: '${i18n.language}' };

      document.documentElement.style.setProperty('--safe-bottom', '${insets.bottom}px');
    })();
    true;
    `,
        [headers, insets.bottom],
    )

    async function saveBase64ImageToAlbum({ dataUrl, fileName = 'share-image.png' }) {
        // 1. 申请权限
        const permission = await MediaLibrary.requestPermissionsAsync(true)
        if (!permission.granted) {
            Alert.alert('没有权限', '请先允许保存到相册')
            return
        }

        // 2. 去掉 dataURL 前缀，只保留 base64 内容
        const base64 = dataUrl.replace(/^data:image\/\w+;base64,/, '')

        // 3. 写入缓存目录
        const fileUri = FileSystemLegacy.cacheDirectory + fileName

        await FileSystemLegacy.writeAsStringAsync(fileUri, base64, {
            encoding: FileSystemLegacy.EncodingType.Base64,
        })

        // 4. 保存到系统相册
        await MediaLibrary.saveToLibraryAsync(fileUri)

        Alert.alert('保存成功', '图片已保存到相册')
    }

    // console.log('[ injectedJavaScript ] >', injectedJavaScript)
    const changeThemes = async (item) => {
        setLoading(true)
        try {
            await dispatch(setFollowTheSystem(item))
            if (item !== 'auto') {
                if (item === theme) return
                dispatch(setTheme(item))
            }
        } catch (error) {
            setLoading(false)

            console.error('Language change error:', error)
        } finally {
            setLoading(false)
        }
    }

    const changeLanguageHandler = async (item) => {
        setLoading(true)

        try {
            await i18n.changeLanguage(item.id)
            dispatch(setLanguage(item))
        } catch (error) {
            setLoading(false)

            console.error('Language change error:', error)
        }
    }
    const handleWebMessage = async (event) => {
        try {
            const { id, action, params } = JSON.parse(event.nativeEvent.data)
            switch (action) {
                case 'change_theme':
                    console.log('[ RN接收change_theme ] >', action, params)
                    changeThemes(params?.theme)
                    break

                case 'change_language':
                    console.log('[ RN接收change_language ] >', action, params)
                    changeLanguageHandler(params)
                    break
                case 'SAVE_IMAGE':
                    console.log('[ RN接收SAVE_IMAGE ] >', action, params)
                    await saveBase64ImageToAlbum(params)
                    break

                default:
                    throw new Error('Unknown action')
            }
        } catch (err) {
            console.log('[ webViewerr ] >', err)
        }
    }

    return (
        <SafeArealayout>
            <View style={{ flex: 1, paddingBottom: insets.bottom }}>
                <WebView
                    ref={webViewRef}
                    source={{ uri: 'http://192.168.0.104:9999/' }}
                    injectedJavaScriptBeforeContentLoaded={injectedJavaScript}
                    style={styles.webview}
                    showsVerticalScrollIndicator={false}
                    bounces={false}
                    automaticallyAdjustContentInsets={false}
                    javaScriptEnabled
                    domStorageEnabled
                    originWhitelist={['*']}
                    mixedContentMode="always"
                    thirdPartyCookiesEnabled
                    sharedCookiesEnabled
                    onError={(e) => console.log(e.nativeEvent)}
                    onHttpError={(e) => console.log(e.nativeEvent)}
                    onMessage={handleWebMessage}
                    onLoadEnd={() => setIsAppReady(true)}
                />
            </View>
        </SafeArealayout>
    )
    // return (
    //     <SafeArealayout>
    //         <KeyboardAwareScrollView
    //             style={{ flex: 1 }}
    //             contentContainerStyle={{ flex: 1 }}
    //             enableOnAndroid={true}
    //             keyboardOpeningTime={0}
    //             extraScrollHeight={0}
    //             keyboardShouldPersistTaps="handled"
    //         >
    //             <View style={[styles.container]}>
    //                 <WebView
    //                     ref={webViewRef}
    //                     source={{ uri: process.env.EXPO_PUBLIC_XCARD_API }}
    //                     injectedJavaScript={injectedJavaScript}
    //                     style={styles.webview}
    //                     showsVerticalScrollIndicator={false}
    //                     bounces={false}
    //                     automaticallyAdjustContentInsets={false}
    //                     javaScriptEnabled
    //                     domStorageEnabled
    //                     onMessage={handleWebMessage}
    //                 />
    //             </View>
    //         </KeyboardAwareScrollView>
    //     </SafeArealayout>
    // )
}

const styles = StyleSheet.create({
    webview: {
        flex: 1,
        backgroundColor: 'transparent',
    },
})

export default MsxWebView
