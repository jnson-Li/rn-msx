import React, { useRef, useEffect } from 'react'
import { View, StyleSheet } from 'react-native'
import { WebView } from 'react-native-webview'

const TradingViewWebView = () => {
    const webViewRef = useRef(null)

    // Function to update the chart (called from native)
    const updateChart = (symbol, interval, theme) => {
        if (webViewRef.current) {
            webViewRef.current.injectJavaScript(`
        window.updateChart("${symbol}", "${interval}", "${theme}");
        true; // Important for Android
      `)
        }
    }

    // Example: Update chart after 3 seconds to test functionality
    useEffect(() => {
        const timer = setTimeout(() => {
            updateChart('BINANCE:ETHUSDT', '30', 'light')
        }, 3000)

        return () => clearTimeout(timer)
    }, [])

    return (
        <View style={styles.container}>
            <WebView
                ref={webViewRef}
                source={{ uri: 'file:///android_asset/tradingview/tv_index.html' }} // or { uri: 'http://...' }
                style={styles.webview}
                originWhitelist={['*']}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                startInLoadingState={true}
                mixedContentMode="always"
                allowFileAccess={true}
                onMessage={(event) => {
                    // Handle messages from the webview if needed
                    console.log('Message from WebView:', event.nativeEvent.data)
                }}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    webview: {
        flex: 1,
        backgroundColor: '#1e1e1e', // Match your HTML background
    },
})

export default TradingViewWebView
