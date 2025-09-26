import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { View, Dimensions, Platform } from 'react-native'
import { WebView } from 'react-native-webview'
import WebViewInjector from '@/views/tradingview/utils/webviewInjector'
const { width, height } = Dimensions.get('window')
const uri = process.env.EXPO_PUBLIC_TRADINGVIEW_URI
const envImg = process.env.EXPO_PUBLIC_APP_VARIANT

const CHART_HEIGHT = height * 0.55 // 固定图表高度为屏幕高度的55%

const TradingViewWebView = (props) => {
    const { detail, interval, theme, onChangeInterval, wsData } = props

    const webViewRef = useRef(null)
    const webViewInjectorRef = useRef(null)
    const [isWebViewLoaded, setIsWebViewLoaded] = useState(false)
    const lastSymbolRef = useRef(null)
    const initializationRef = useRef(false)

    const colors = useMemo(
        () => ({
            upColor: theme === 'dark' ? '#27ad75' : '#3b8356',
            downColor: theme === 'dark' ? '#f0616d' : '#be3437',
        }),
        [theme],
    )

    // 初始化 WebViewInjector 初始化1次
    useEffect(() => {
        if (!webViewInjectorRef.current) {
            webViewInjectorRef.current = new WebViewInjector(webViewRef)
        }
    }, [])

    // 缓存回调函数
    const changeInterval = useCallback(
        (newInterval) => {
            if (onChangeInterval) {
                onChangeInterval(newInterval)
            }
        },
        [onChangeInterval],
    )
    // console.log('[ webViewInjectorRef.current ] >', webViewInjectorRef.current)
    // 处理 WebView 消息
    const handleWebViewMessage = useCallback(
        (event) => {
            try {
                const data = JSON.parse(event.nativeEvent.data)

                switch (data.type) {
                    case 'LOG':
                        switch (data.level) {
                            case 'error':
                                console.error(`[TradingView Error] ${data.message}`, data.data)
                                break
                            case 'warn':
                                console.warn(`[TradingView Warning] ${data.message}`, data.data)
                                break
                            case 'info':
                            case 'log':
                                console.log(`[TradingView Log] ${data.message}`, data.data)
                                break
                        }
                        break
                    case 'SUBSCRIBE_BARS':
                        const { symbol: webSymbol, resolution, callback, subscriberUID } = data
                        changeInterval(resolution)
                        break
                    case 'UNSUBSCRIBE_BARS':
                        const { unSubscriberUID } = data
                        console.log('UNSUBSCRIBE_BARS>>>>>>>>', unSubscriberUID)
                        break
                    default:
                        console.log('Unknown WebView message:', data)
                }
            } catch (error) {
                console.error('Failed to parse WebView message:', error)
                console.log('Raw message:', event.nativeEvent.data)
            }
        },
        [changeInterval],
    )

    // WebView 加载完成处理
    const handleLoadEnd = useCallback(
        (event) => {
            if (!event.nativeEvent.loading && !initializationRef.current) {
                setIsWebViewLoaded(true)
                initializationRef.current = true

                if (webViewInjectorRef.current && detail?.symbol) {
                    console.log('Initializing TradingView with symbol:', detail.symbol)
                    webViewInjectorRef.current.initTradingView({
                        interval,
                        theme,
                        ...detail,
                        // ...colors
                    })
                    lastSymbolRef.current = detail.symbol
                }
            }
        },
        [detail, interval, theme, colors],
    )

    // symbol真正变化时 处理
    useEffect(() => {
        if (
            isWebViewLoaded &&
            webViewInjectorRef.current &&
            detail?.symbol &&
            detail.symbol !== lastSymbolRef.current
        ) {
            console.log('Symbol changed from', lastSymbolRef.current, 'to', detail.symbol)

            webViewInjectorRef.current.setSymbol(detail.symbol)
            webViewInjectorRef.current.initTradingView({
                interval,
                theme,
                ...detail,
                // ...colors
            })

            lastSymbolRef.current = detail.symbol
        }
    }, [detail?.symbol, isWebViewLoaded, interval, theme, colors])

    // 处理实时数据更新  防抖
    // const wsDataTimeoutRef = useRef(null)
    useEffect(() => {
        if (isWebViewLoaded && webViewInjectorRef.current && wsData) {
            // // 清除之前的定时器
            // if (wsDataTimeoutRef.current) {
            //     clearTimeout(wsDataTimeoutRef.current)
            // }

            // // 避免频繁更新
            // wsDataTimeoutRef.current = setTimeout(() => {
            webViewInjectorRef.current.sendMessageToWeb(wsData)
            // }, 50) // 50ms 防抖
        }
        console.log('wsData>>>>>>>>', wsData)
        // return () => {
        //     if (wsDataTimeoutRef.current) {
        //         clearTimeout(wsDataTimeoutRef.current)
        //     }
        // }
    }, [wsData, isWebViewLoaded])

    // 错误处理
    const handleError = useCallback((error) => {
        console.error('WebView error:', error)
        setIsWebViewLoaded(false)
        initializationRef.current = false
    }, [])

    const handleHttpError = useCallback((syntheticEvent) => {
        const { nativeEvent } = syntheticEvent
        console.error('HTTP Error:', nativeEvent)
    }, [])

    const handleConsoleMessage = useCallback((message) => {
        console.log('WebView Console:', message.message)
    }, [])

    // 清理函数
    useEffect(() => {
        return () => {
            // if (wsDataTimeoutRef.current) {
            //     clearTimeout(wsDataTimeoutRef.current)
            // }
            // 重置状态
            initializationRef.current = false
            lastSymbolRef.current = null
        }
    }, [])

    return (
        <View style={{ width: width, height: CHART_HEIGHT }} className="bg-[--bg-color]">
            <WebView
                ref={webViewRef}
                source={{
                    uri: 'http://192.168.31.175:5500/assets/tradingview/tv_index.html',
                    // uri: uri,
                }}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                allowFileAccess={true}
                allowUniversalAccessFromFileURLs={true}
                mixedContentMode="always"
                scalesPageToFit={true}
                scrollEnabled={false}
                nestedScrollEnabled={false}
                allowFileAccessFromFileURLs={true}
                onShouldStartLoadWithRequest={() => true}
                bounces={false}
                originWhitelist={['*']}
                overScrollMode="never"
                onLoadEnd={handleLoadEnd}
                onError={handleError}
                onConsoleMessage={handleConsoleMessage}
                onHttpError={handleHttpError}
                onMessage={handleWebViewMessage}
                containerStyle={{ backgroundColor: 'transparent' }}
                webviewDebuggingEnabled={true}
            />
        </View>
    )
}

TradingViewWebView.displayName = 'TradingViewWebView'

export default TradingViewWebView
