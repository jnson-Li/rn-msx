import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { View, StyleSheet, Text, Pressable, Platform, ActivityIndicator } from 'react-native'
import { WebView } from 'react-native-webview'
import { useTranslation } from 'react-i18next'
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs'
import WebViewManager from './WebViewManager'
import { getInjectScript } from './inject'
import { useSelector } from 'react-redux'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { syncTheme, syncToken, syncWebViewInsets, syncLanguage } from './sync'
import { emitter } from '@/utils/bus'
import { jsTheme } from '@/theme/jstheme'

export const webviewControl = {
    show: () => {},
    hide: () => {},
    /** 重新加载 H5（切到钱包 Tab 等场景可调用以拉取最新数据） */
    reload: () => {},
    setTabBarHeight: (h) => {},
    setInsetsTop: (h) => {},
    setInseTsBottom: (h) => {},
}

export default function WebViewProvider({ children }) {
    const { t } = useTranslation()
    const ref = useRef(null)
    const [token, setToken] = useState(null)
    const [loadError, setLoadError] = useState(false)
    const [retrying, setRetrying] = useState(false)
    /** 首次加载 / reload / 整页导航时的全屏 loading（与错误重试遮罩同区域） */
    const [webLoading, setWebLoading] = useState(false)
    const theme = useSelector((state) => state.user.theme)
    const language = useSelector((state) => state.user.language)
    // 登录/登出后 AsyncStorage 会变，但本组件不会自动重读；仅 mount 读一次会导致「先登录再进钱包」时 token 仍为空、WebView 不挂载 → 黑屏
    const isLoggedIn = useSelector((state) => state.user.isLoggedIn)

    const palette = useMemo(() => jsTheme[theme === 'dark' ? 'dark' : 'light'], [theme])

    const [visible, setVisible] = useState(false)
    const [tabBarHeight, setTabBarHeight] = useState(0)
    const [insetsTop, setInsetsTop] = useState(0)
    const [insetsBottom, setInsetsBottom] = useState(0)
    /** H5 离开首页隐藏 TabBar 时，布局上不应再预留 TabBar 高度（否则可能仍按旧高度留白或测量不准） */
    const [h5TabBarHidden, setH5TabBarHidden] = useState(false)

    // 只有拿到 token 后才开始预加载 WebView
    const shouldLoadWebView = Boolean(token)

    // 每次登录会话用当前 token/theme 注入；退出后 token 清空，下次挂载必须用新账号的 token（勿复用 initialEnvRef，否则会一直是首次登录时的旧 token）
    const injectedJavaScriptBeforeContentLoaded = useMemo(
        () =>
            getInjectScript({
                token: token ?? '',
                theme,
                language,
            }),
        [token, theme, language],
    )

    useEffect(() => {
        let cancelled = false
        const syncTokenFromStorage = async () => {
            const storedToken = await AsyncStorage.getItem('token')
            if (!cancelled) setToken(storedToken || '')
        }
        syncTokenFromStorage()
        return () => {
            cancelled = true
        }
    }, [isLoggedIn])

    useEffect(() => {
        setLoadError(false)
        setRetrying(false)
        if (token) setWebLoading(true)
    }, [token])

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

    useEffect(() => {
        if (WebViewManager.ready && theme) {
            console.log('Theme changed, syncing to WebView:', theme)
            syncTheme(theme)
        }
    }, [theme])

    useEffect(() => {
        if (WebViewManager.ready && language?.id) {
            // console.log('Language changed, syncing to WebView:', language)
            syncLanguage(language)
        }
    }, [language])

    // 关键：避免每次 re-render 都创建新的 source 对象，导致 WebView 认为需要重新加载
    const webSource = useMemo(
        () => ({
            uri: 'https://xcard-test-frontend.pages.dev/xcard#/xcard',
        }),
        [],
    )
    const lastUrlRef = useRef('')
    const baseUrl = 'https://xcard-test-frontend.pages.dev/xcard#/xcard'

    // ✅ 动态获取 TabBar 高度（关键）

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
        webviewControl.setTabBarHeight = (h) => setTabBarHeight(h)
        webviewControl.setInsetsTop = (h) => setInsetsTop(h)
        webviewControl.setInseTsBottom = (h) => setInsetsBottom(h)
    }, [])

    useEffect(() => {
        const handler = ({ hidden }) => setH5TabBarHidden(Boolean(hidden))
        emitter.on('H5_TABBAR_VISIBILITY', handler)
        return () => emitter.off('H5_TABBAR_VISIBILITY', handler)
    }, [])

    const webviewLayoutBottom = (h5TabBarHidden ? 0 : tabBarHeight) + insetsBottom

    useEffect(() => {
        syncWebViewInsets({
            top: insetsTop,
            bottom: insetsBottom,
            layoutBottom: webviewLayoutBottom,
        })
    }, [insetsTop, insetsBottom, webviewLayoutBottom])

    // Android：WebView 在原生层常叠在 RN 兄弟节点之上，zIndex 盖不住系统错误页；出错时用透明度隐藏 WebView，只显示自定义遮罩
    const obscuringWebView = loadError || retrying || webLoading

    return (
        <View style={{ flex: 1 }}>
            {/* 页面内容（包含 TabBar） */}
            <View style={{ flex: 1 }}>{children}</View>

            {/* 👇 WebView 层 */}
            <View
                pointerEvents={visible ? 'auto' : 'none'}
                style={[
                    styles.webviewContainer,
                    Platform.OS === 'android' && styles.webviewClip,
                    { top: insetsTop, bottom: webviewLayoutBottom },
                    visible ? styles.show : styles.hide,
                ]}
            >
                {shouldLoadWebView && (
                    <View className="flex-1" collapsable={false}>
                        <WebView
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

                                if (data.type === 'INJECTION_COMPLETE') {
                                    WebViewManager.markReady()
                                }
                                // console.log('data>>>>>>>>>>>>>>>>>>>>>>>>>>>', data)
                            }}
                            onNavigationStateChange={(navState) => {
                                console.log('当前URL:', navState.url)
                                const url = navState?.url || ''
                                if (!url || url === lastUrlRef.current) return
                                lastUrlRef.current = url

                                // url 离开首页（进入 H5 二级页/详情）就隐藏 TabBar
                                const shouldHideTabbar = url !== baseUrl
                                emitter.emit('H5_TABBAR_VISIBILITY', {
                                    hidden: shouldHideTabbar,
                                    url,
                                })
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
