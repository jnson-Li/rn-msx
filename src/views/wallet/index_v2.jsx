import React, { useState, useEffect, useRef } from 'react'
import { View, ActivityIndicator } from 'react-native'
import { WebView } from 'react-native-webview'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'

export default function WalletH5Page() {
    const webviewRef = useRef(null)

    const theme = useSelector((state) => state.user.theme)

    const [token, setToken] = useState(null)

    const [webReady, setWebReady] = useState(false)

    const bgColor = jsTheme[theme].bgColor

    useEffect(() => {
        const init = async () => {
            const storedToken = await AsyncStorage.getItem('token')
            setToken(storedToken || '')
        }
        init()
    }, [])

    // 提前注入 JS
    const injectedJS = `
    (function() {

        localStorage.setItem('token', '${token}');
        localStorage.setItem('theme', '${theme}');

        window.APP_ENV = 'expo';

         // 调试：确认注入成功
        console.log('[WebView] Token injected:', !!localStorage.getItem('token'));
        console.log('[WebView] Theme injected:', localStorage.getItem('theme'));
        
        // 错误捕获函数
    function sendError(type, error) {
        try {
            window.ReactNativeWebView.postMessage(JSON.stringify({
                type: type,
                message: error.message || String(error),
                stack: error.stack,
                timestamp: new Date().toISOString()
            }));
        } catch (e) {
            console.log('Error sending message:', e);
        }
    }
    
    // 捕获全局错误
    window.onerror = function(message, source, lineno, colno, error) {
        sendError('JS_ERROR', { message, source, lineno, colno, stack: error?.stack });
        return true; // 阻止默认处理
    };
    
    // 捕获未处理的 Promise 错误
    window.addEventListener('unhandledrejection', function(event) {
        sendError('PROMISE_ERROR', event.reason);
    });
    
    // 重写 console.error
    const originalConsoleError = console.error;
    console.error = function(...args) {
        sendError('CONSOLE_ERROR', { 
            message: args.map(arg => 
                typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
            ).join(' ')
        });
        originalConsoleError.apply(console, args);
    };
    asdasdad
    // 捕获所有控制台方法（可选）
    ['log', 'warn', 'info', 'debug'].forEach(method => {
        const original = console[method];
        console[method] = function(...args) {
            // 可以选择只发送 error 级别的，或者全部发送
            if (method === 'error') {
                window.ReactNativeWebView?.postMessage(JSON.stringify({
                    type: 'CONSOLE_' + method.toUpperCase(),
                    message: args.map(arg => 
                        typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
                    ).join(' ')
                }));
            }
            original.apply(console, args);
        };
    });

        // 发送注入完成的消息
         window.ReactNativeWebView?.postMessage(JSON.stringify({
            type: 'INJECTION_COMPLETE',
            hasToken: !!localStorage.getItem('token')
        }));

    })();
    true;
    `

    // token没准备好时直接 loading
    if (token === null) {
        return (
            <View
                style={{
                    flex: 1,
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: bgColor,
                }}
            >
                {/* <ActivityIndicator size="large" /> */}
            </View>
        )
    }

    return (
        <View
            style={{
                flex: 1,
                backgroundColor: bgColor,
            }}
        >
            <WebView
                ref={webviewRef}
                source={{
                    uri: 'https://xcard-test-frontend.pages.dev/xcard',
                }}
                injectedJavaScriptBeforeContentLoaded={injectedJS}
                javaScriptEnabled
                domStorageEnabled
                style={{
                    flex: 1,
                    opacity: webReady ? 1 : 0,
                    backgroundColor: bgColor,
                }}
                containerStyle={{
                    backgroundColor: bgColor,
                }}
                onLoadStart={() => {
                    setWebReady(false)
                }}
                onLoadEnd={() => {
                    setWebReady(true)
                }}
                onError={(err) => {
                    console.log('[ WalletH5Page-error ] >', err)
                }}
                cacheEnabled={true}
                cacheMode="LOAD_CACHE_ELSE_NETWORK"
                onMessage={(event) => {
                    const data = JSON.parse(event.nativeEvent.data)
                    console.log('[WebView Message]', data)
                    if (data.type === 'INJECTION_COMPLETE') {
                        console.log('注入完成，是否有token:', data.hasToken)
                    }
                }}
                bounces={false}
                overScrollMode="never"
                contentMode="mobile"
                allowsFullscreenVideo={true}
                showsHorizontalScrollIndicator={false}
                showsVerticalScrollIndicator={false}
                renderLoading={() => {
                    return null
                }}
                startInLoadingState={false}
            />

            {!webReady && (
                <View
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        justifyContent: 'center',
                        alignItems: 'center',
                        backgroundColor: bgColor,
                    }}
                >
                    {/* <ActivityIndicator size="large" /> */}
                </View>
            )}
        </View>
    )
}

// import { useEffect, useCallback } from 'react'
// import { View } from 'react-native'
// import { webviewControl } from '@/views/webview/WebViewProvider'
// import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs'
// import { useFocusEffect } from '@react-navigation/native'
// import { useSafeAreaInsets } from 'react-native-safe-area-context'
// export default function WalletH5Page() {
//     const tabBarHeight = useBottomTabBarHeight()
//     const insets = useSafeAreaInsets()
//     useFocusEffect(
//         useCallback(() => {
//             webviewControl.show()

//             return () => {
//                 webviewControl.hide()
//             }
//         }, []),
//     )

//     useEffect(() => {
//         webviewControl.setTabBarHeight(tabBarHeight)
//         webviewControl.setInsetsTop(insets.top)
//     }, [tabBarHeight])
//     return <View style={{ flex: 1 }} />
// }
