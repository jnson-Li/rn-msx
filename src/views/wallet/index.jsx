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

        window.APP_ENV = 'expo';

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
