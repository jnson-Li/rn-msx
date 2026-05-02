import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { View, StyleSheet, Text, Pressable, Platform, ActivityIndicator } from 'react-native'
import { WebView } from 'react-native-webview'
import { useTranslation } from 'react-i18next'
import WebViewManager from './WebViewManager'
import { getInjectScript } from './inject'
import { useSelector } from 'react-redux'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { syncWebViewInsets } from './sync'
import { jsTheme } from '@/theme/jstheme'
import { TAB_BAR_PROTRUSION_HEIGHT } from '@/navigation/tab-bar-constants'
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight'
import { isAndroidXiaomiOrOnePlusWebViewKeyboardPad } from '@/utils/device-info'
import { emitter } from '@/utils/bus'
import { getActiveWebViewBaseURL } from '@/api/api-domain-selector'

export const webviewControl = {
    show: () => {},
    hide: () => {},
    reload: () => {},
    setTabBarHeight: (h) => {},
    setInsetsTop: (h) => {},
    setInseTsBottom: (h) => {},
    setWebPath: (k) => {},
}

export default function WebViewProvider({ children }) {
    const { t } = useTranslation()
    const ref = useRef(null)
    const [token, setToken] = useState(null)
    const [webKey, setWebKey] = useState('xcard') // 'xcard' | 'globalTransfer'
    const [webApi, setWebApi] = useState('')
    const [loadError, setLoadError] = useState(false)
    const [retrying, setRetrying] = useState(false)
    const [webLoading, setWebLoading] = useState(false)
    const theme = useSelector((state) => state.user.theme)
    const language = useSelector((state) => state.user.language)
    const isLoggedIn = useSelector((state) => state.user.isLoggedIn)
    const keyboardHeight = useKeyboardHeight()

    const palette = useMemo(() => jsTheme[theme === 'dark' ? 'dark' : 'light'], [theme])

    const [visible, setVisible] = useState(false)
    const [tabBarHeight, setTabBarHeight] = useState(0)
    const [insetsTop, setInsetsTop] = useState(0)
    const [insetsBottom, setInsetsBottom] = useState(0)

    const shouldLoadWebView = Boolean(token && webApi)

    const injectedJavaScriptBeforeContentLoaded = useMemo(
        () =>
            getInjectScript({
                token: token ?? '',
                theme,
                language,
                url: webKey,
            }),
        [token, theme, language, webKey],
    )

    useEffect(() => {
        let cancelled = false

        getActiveWebViewBaseURL()
            .then((baseURL) => {
                if (!cancelled && baseURL) {
                    setWebApi(baseURL)
                }
            })
            .catch((error) => {
                console.warn('[WebViewProvider] resolve webview api failed:', error)
            })

        return () => {
            cancelled = true
        }
    }, [])

    useEffect(() => {
        const syncTokenFromStorage = async () => {
            const storedToken = await AsyncStorage.getItem('token')
            setToken(storedToken || '')
        }

        if (isLoggedIn) {
            ref.current?.reload?.()
        }

        syncTokenFromStorage()
    }, [isLoggedIn])

    useEffect(() => {
        setLoadError(false)
        setRetrying(false)
        if (token) setWebLoading(true)
    }, [token, webApi])

    const handleWebViewError = useCallback(() => {
        setLoadError(true)
        setRetrying(false)
        setWebLoading(false)
    }, [])

    const handleHttpError = useCallback((event) => {
        const code = event?.nativeEvent?.statusCode
        if (code != null && code >= 400) {
            setLoadError(true)
            setRetrying(false)
            setWebLoading(false)
        }
    }, [])

    const handleLoadStart = useCallback(() => {
        setWebLoading(true)
    }, [])

    const handleLoadEnd = useCallback(() => {
        setRetrying(false)
        setWebLoading(false)
    }, [])

    const handleLoad = useCallback(() => {
        setLoadError(false)
        setRetrying(false)
        setWebLoading(false)
    }, [])

    const handleRetry = useCallback(() => {
        setLoadError(false)
        setRetrying(true)
        ref.current?.reload?.()
    }, [])

    const webSources = useMemo(() => {
        const normalizedWebApi = webApi ? `${webApi.replace(/\/+$/, '')}/` : ''

        return {
            xcard: { uri: `${normalizedWebApi}#xcard` },
            globalTransfer: { uri: `${normalizedWebApi}#global-transfer` },
        }
    }, [webApi])
    const webSource = webSources[webKey] ?? webSources.xcard

    useEffect(() => {
        if (ref.current) {
            WebViewManager.setRef(ref.current)
        }

        webviewControl.show = () => setVisible(true)
        webviewControl.hide = () => setVisible(false)
        webviewControl.reload = () => {
            setLoadError(false)
            setRetrying(false)
            setWebLoading(true)
            ref.current?.reload?.()
        }
        webviewControl.setWebPath = (key) => {
            setLoadError(false)
            setRetrying(false)
            // setWebLoading(true)
            setWebKey(key)
        }
        webviewControl.setTabBarHeight = (h) => setTabBarHeight(h)
        webviewControl.setInsetsTop = (h) => setInsetsTop(h)
        webviewControl.setInseTsBottom = (h) => setInsetsBottom(h)
    }, [])

    const webviewBottomOffset = tabBarHeight + TAB_BAR_PROTRUSION_HEIGHT
    /** 仅小米系/一加 Android + WebView 展示时抬高底部（该类机型易挡 H5 弹窗输入） */
    const keyboardBottomPad =
        visible && isAndroidXiaomiOrOnePlusWebViewKeyboardPad() ? keyboardHeight : 0
    // const webviewLayoutBottom = webviewBottomOffset + insetsBottom
    const webviewLayoutBottom = webviewBottomOffset

    useEffect(() => {
        syncWebViewInsets({
            top: insetsTop,
            bottom: insetsBottom,
            layoutBottom: webviewLayoutBottom,
        })
    }, [insetsTop, insetsBottom, webviewLayoutBottom])

    const obscuringWebView = loadError || retrying || webLoading

    return (
        <View style={{ flex: 1 }}>
            <View style={{ flex: 1 }}>{children}</View>

            <View
                pointerEvents={visible ? 'auto' : 'none'}
                style={[
                    styles.webviewContainer,
                    Platform.OS === 'android' && styles.webviewClip,
                    {
                        top: insetsTop,
                        bottom:
                            webKey === 'xcard'
                                ? webviewBottomOffset + keyboardBottomPad
                                : insetsBottom + keyboardBottomPad,
                    },
                    visible ? styles.show : styles.hide,
                ]}
            >
                {shouldLoadWebView && (
                    <View className="flex-1" collapsable={false}>
                        <WebView
                            key={`webview-${webKey}-${webApi}`}
                            ref={(node) => {
                                ref.current = node
                                if (node) {
                                    WebViewManager.setRef(node)
                                }
                            }}
                            source={webSource}
                            style={[
                                { flex: 1, backgroundColor: palette.bgColor },
                                obscuringWebView && { opacity: 0 },
                            ]}
                            pointerEvents={obscuringWebView ? 'none' : 'auto'}
                            javaScriptEnabled
                            domStorageEnabled
                            injectedJavaScriptBeforeContentLoaded={
                                injectedJavaScriptBeforeContentLoaded
                            }
                            onError={handleWebViewError}
                            onHttpError={handleHttpError}
                            onLoadStart={handleLoadStart}
                            onLoad={handleLoad}
                            onLoadEnd={handleLoadEnd}
                            onRenderProcessGone={
                                Platform.OS === 'android'
                                    ? (e) => {
                                          if (e.nativeEvent?.didCrash) {
                                              handleWebViewError()
                                          }
                                          return true
                                      }
                                    : undefined
                            }
                            onContentProcessDidTerminate={handleWebViewError}
                            onMessage={(event) => {
                                const raw = event?.nativeEvent?.data
                                let data = {}
                                try {
                                    data = JSON.parse(raw || '{}')
                                } catch (e) {
                                    console.warn('H5 message parse failed:', e, raw)
                                    return
                                }

                                // if (data.type === 'NAVIGATE') {
                                //     emitter.emit('NAVIGATE', data.payload)
                                // }

                                if (data.type === 'INJECTION_COMPLETE') {
                                    WebViewManager.markReady()
                                }

                                if (data.type === 'TAB_BAR_HIDE') {
                                    emitter.emit('WALLET_H5_TAB_BAR', { hidden: true })
                                }
                                if (data.type === 'TAB_BAR_SHOW') {
                                    emitter.emit('WALLET_H5_TAB_BAR', { hidden: false })
                                }
                            }}
                            bounces={false}
                            overScrollMode="never"
                            contentMode="mobile"
                            showsHorizontalScrollIndicator={false}
                            showsVerticalScrollIndicator={false}
                            startInLoadingState={false}
                        />
                        {(loadError || retrying || webLoading) && (
                            <View
                                style={[
                                    styles.overlay,
                                    {
                                        backgroundColor: palette.bgColor,
                                        elevation: 1000,
                                    },
                                ]}
                                pointerEvents="auto"
                            >
                                {retrying || webLoading ? (
                                    <ActivityIndicator
                                        size="large"
                                        color={palette.colorBackgroundPrimary300}
                                    />
                                ) : (
                                    <>
                                        <Text
                                            style={[
                                                styles.overlayMessage,
                                                { color: palette.colorText },
                                            ]}
                                        >
                                            {t('webview_xcard_load_failed')}
                                        </Text>
                                        <Pressable
                                            onPress={handleRetry}
                                            style={[
                                                styles.retryBtn,
                                                { backgroundColor: palette.btnBgColor },
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.retryBtnText,
                                                    {
                                                        color:
                                                            theme === 'dark'
                                                                ? '#000000'
                                                                : '#ffffff',
                                                    },
                                                ]}
                                            >
                                                {t('webview_xcard_tap_refresh')}
                                            </Text>
                                        </Pressable>
                                    </>
                                )}
                            </View>
                        )}
                    </View>
                )}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 1000,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 28,
    },
    overlayMessage: {
        marginBottom: 20,
        textAlign: 'center',
        fontSize: 15,
        lineHeight: 22,
    },
    retryBtn: {
        minWidth: 140,
        alignItems: 'center',
        borderRadius: 999,
        paddingVertical: 12,
        paddingHorizontal: 28,
    },
    retryBtnText: {
        fontSize: 15,
        fontWeight: '600',
    },
    webviewContainer: {
        position: 'absolute',
        left: 0,
        right: 0,
        zIndex: 999,
        elevation: 999,
    },
    webviewClip: {
        overflow: 'hidden',
    },
    show: {
        transform: [{ translateY: 0 }],
        opacity: 1,
    },
    hide: {
        transform: [{ translateY: 2000 }],
        opacity: 0,
    },
})
