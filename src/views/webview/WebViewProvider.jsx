import React, { useEffect, useMemo, useRef, useState } from 'react'
import { View, StyleSheet } from 'react-native'
import { WebView } from 'react-native-webview'
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs'
import WebViewManager from './WebViewManager'
import { getInjectScript } from './inject'
import { useSelector } from 'react-redux'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { syncTheme, syncToken } from './sync'
import { emitter } from '@/utils/bus'

export const webviewControl = {
    show: () => {},
    hide: () => {},
    setTabBarHeight: (h) => {},
    setInsetsTop: (h) => {},
}

export default function WebViewProvider({ children }) {
    const ref = useRef(null)
    const [token, setToken] = useState(null)
    const theme = useSelector((state) => state.user.theme)
    // 登录/登出后 AsyncStorage 会变，但本组件不会自动重读；仅 mount 读一次会导致「先登录再进钱包」时 token 仍为空、WebView 不挂载 → 黑屏
    const isLoggedIn = useSelector((state) => state.user.isLoggedIn)

    const [visible, setVisible] = useState(false)
    const [tabBarHeight, setTabBarHeight] = useState(0)
    const [insetsTop, setInsetsTop] = useState(0)

    // 只有拿到 token 后才开始预加载 WebView
    const shouldLoadWebView = Boolean(token)

    // 首次加载时注入 token/theme；后续变化走 WebViewSync（避免 WebView reload）
    const initialEnvRef = useRef({ token: '', theme: 'light', ready: false })
    if (!initialEnvRef.current.ready && token) {
        initialEnvRef.current = { token, theme, ready: true }
    }

    const injectedJavaScriptBeforeContentLoaded = useMemo(() => {
        return getInjectScript({
            token: initialEnvRef.current.token,
            theme: initialEnvRef.current.theme,
        })
    }, [initialEnvRef.current.ready])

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
        if (WebViewManager.ready && theme) {
            console.log('Theme changed, syncing to WebView:', theme)
            syncTheme(theme)
        }
    }, [theme])

    // 关键：避免每次 re-render 都创建新的 source 对象，导致 WebView 认为需要重新加载
    const webSource = useMemo(
        () => ({
            uri: 'https://xcard-test-frontend.pages.dev/xcard#/xcard',
        }),
        [],
    )
    const webViewStyle = useMemo(() => ({ flex: 1 }), [])
    const lastUrlRef = useRef('')
    const baseUrl = 'https://xcard-test-frontend.pages.dev/xcard#/xcard'

    // ✅ 动态获取 TabBar 高度（关键）

    useEffect(() => {
        if (ref.current) {
            WebViewManager.setRef(ref.current)
        }

        webviewControl.show = () => setVisible(true)
        webviewControl.hide = () => setVisible(false)
        webviewControl.setTabBarHeight = (h) => setTabBarHeight(h)
        webviewControl.setInsetsTop = (h) => setInsetsTop(h)
    }, [])

    return (
        <View style={{ flex: 1 }}>
            {/* 页面内容（包含 TabBar） */}
            <View style={{ flex: 1 }}>{children}</View>

            {/* 👇 WebView 层 */}
            <View
                pointerEvents={visible ? 'auto' : 'none'}
                style={[
                    styles.webviewContainer,
                    { top: insetsTop, bottom: tabBarHeight }, // ✅ 用动态值
                    visible ? styles.show : styles.hide,
                ]}
            >
                {shouldLoadWebView && (
                    <WebView
                        ref={(node) => {
                            ref.current = node
                            if (node) {
                                WebViewManager.setRef(node)
                            }
                        }}
                        source={webSource}
                        style={webViewStyle}
                        javaScriptEnabled
                        domStorageEnabled
                        injectedJavaScriptBeforeContentLoaded={
                            injectedJavaScriptBeforeContentLoaded
                        }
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
                )}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    webviewContainer: {
        position: 'absolute',
        left: 0,
        right: 0,
        zIndex: 999,
        elevation: 999,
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
