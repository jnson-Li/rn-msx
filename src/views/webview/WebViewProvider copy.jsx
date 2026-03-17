import React, { createContext, useRef, useEffect, useState } from 'react'
import { View, StyleSheet } from 'react-native'
import { WebView } from 'react-native-webview'
import WebViewManager from './WebViewManager'
import { getInjectScript } from './inject'

export const WebViewContext = createContext(null)

export const webviewControl = {
    attach: () => {},
    detach: () => {},
}

export default function WebViewProvider({ children }) {
    const webviewRef = useRef(null)

    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        if (webviewRef.current) {
            WebViewManager.setRef(webviewRef.current)
        }

        webviewControl.attach = () => setMounted(true)
        webviewControl.detach = () => setMounted(false)
    }, [])

    return (
        <WebViewContext.Provider value={{ webviewRef }}>
            <View style={{ flex: 1 }}>
                {children}

                {/* 👇 预加载（永远存在） */}
            </View>
            <View>
                <WebView
                    ref={webviewRef}
                    source={{
                        uri: 'https://xcard-test-frontend.pages.dev/xcard',
                    }}
                    style={[
                        styles.webview,
                        !mounted && styles.hiddenWebview, // 👈 未挂载时隐藏
                    ]}
                    javaScriptEnabled
                    domStorageEnabled
                    cacheEnabled
                    cacheMode="LOAD_CACHE_ELSE_NETWORK"
                    injectedJavaScriptBeforeContentLoaded={getInjectScript()}
                    onMessage={(e) => {
                        const data = JSON.parse(e.nativeEvent.data || '{}')

                        if (data.type === 'INJECTION_COMPLETE') {
                            WebViewManager.markReady()
                        }
                    }}
                />
            </View>
        </WebViewContext.Provider>
    )
}

const styles = StyleSheet.create({
    webview: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: 999,
    },
    hiddenWebview: {
        width: 1,
        height: 1,
        opacity: 0,
        zIndex: -1,
    },
})
