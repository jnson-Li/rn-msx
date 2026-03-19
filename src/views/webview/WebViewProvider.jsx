import React, { useEffect, useMemo, useRef, useState } from 'react'
import { View, StyleSheet } from 'react-native'
import { WebView } from 'react-native-webview'
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs'
import WebViewManager from './WebViewManager'
import { getInjectScript } from './inject'
import { useSelector } from 'react-redux'
import AsyncStorage from '@react-native-async-storage/async-storage'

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
    const [visible, setVisible] = useState(false)
    const [tabBarHeight, setTabBarHeight] = useState(0)
    const [insetsTop, setInsetsTop] = useState(0)

    // 关键：避免每次 re-render 重新传入新的 injectedJavaScriptBeforeContentLoaded 导致 WebView 重载
    const injectedJavaScriptBeforeContentLoaded = useMemo(
        () => getInjectScript({ token, theme }),
        [token, theme],
    )

    useEffect(() => {
        const init = async () => {
            const storedToken = await AsyncStorage.getItem('token')
            setToken(storedToken || '')
        }
        init()
    }, [])

    // 关键：避免每次 re-render 都创建新的 source 对象，导致 WebView 认为需要重新加载
    const webSource = useMemo(
        () => ({
            uri: 'https://xcard-test-frontend.pages.dev/xcard',
        }),
        [],
    )
    const webViewStyle = useMemo(() => ({ flex: 1 }), [])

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
                <WebView
                    ref={ref}
                    source={webSource}
                    style={webViewStyle}
                    javaScriptEnabled
                    domStorageEnabled
                    injectedJavaScriptBeforeContentLoaded={injectedJavaScriptBeforeContentLoaded}
                    onMessage={(event) => {
                        const data = JSON.parse(event.nativeEvent.data || '{}')

                        if (data.type === 'INJECTION_COMPLETE') {
                            console.log('H5 -> RN:', data)
                        }
                    }}
                    bounces={false}
                    overScrollMode="never"
                    contentMode="mobile"
                    showsHorizontalScrollIndicator={false}
                    showsVerticalScrollIndicator={false}
                    startInLoadingState={false}
                />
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
