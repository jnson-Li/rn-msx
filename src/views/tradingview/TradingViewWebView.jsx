import React, { use, useEffect, useRef, useState } from 'react'
import {
    View,
    StyleSheet,
    Dimensions,
    Platform,
    TouchableOpacity,
    Text,
    Modal,
    ActivityIndicator,
} from 'react-native'
import { WebView } from 'react-native-webview'
import WebViewInjector from '@/views/tradingview/utils/webviewInjector'
import { useSelector, useDispatch } from 'react-redux'
import { setResolution } from '@/store/slices/contractslices'
import { useWebSocket } from '@/hooks/useWebSocket'
import { Button } from 'react-native'
const { width, height } = Dimensions.get('window')
import pubsub from '@/utils/pubsub'
const CHART_HEIGHT = height * 0.55 // 固定图表高度为屏幕高度的55%

const TradingViewWebView = ({ symbol = 'AAPL.M-USD', interval = '15m', theme = 'dark', sType = 1 }) => {
    const uri = Platform.OS === 'android' ? { uri: 'file:///android_asset/tradingview/tv_index.html' } : { uri: 'tradingview/tv_index.html' }
    const webViewRef = useRef(null)
    const [isError, setIsError] = useState(false)
    const [showTools, setShowTools] = useState(false)
    const upColor = theme === 'dark' ? '#27ad75' : '#3b8356'
    const downColor = theme === 'dark' ? '#f0616d' : '#be3437'
    const webViewInjector = new WebViewInjector(webViewRef)
    const dispatch = useDispatch()
    // const [subTimeInterval, setSubTimeInterval] = useState('15m')
    // const prevSymbolRef = useRef();
    // const prevSubTimeIntervalRef = useRef();
    // const { isConnected, messages, send, error } = useWebSocket({
    //     onMessage: (message) => {
    //         webViewInjector.sendMessageToWeb(message);
    //     },
    //     onError: (error) => {
    //         console.error('WebSocket error:', error)
    //     },
    //     autoReconnect: true,
    //     reconnectInterval: 10000,
    // })

    // useEffect(() => {
    //     const prevSymbol = prevSymbolRef.current;
    //     const prevSubTimeInterval = prevSubTimeIntervalRef.current;
    //     // 示例：比较新旧值
    //     if (prevSymbol !== symbol || prevSubTimeInterval !== subTimeInterval) {
    //         const subscriptionKey = `${sType}_${prevSymbol}_${prevSubTimeInterval}`

    //         console.log("打印旧的symbol", prevSymbol, subscriptionKey);

    //         handleSendUnsubscribe(subscriptionKey);
    //     }
    //     webViewInjector.setSymbol(symbol);
    //     // 更新 ref 的值为当前 symbol，供下次使用
    //     prevSymbolRef.current = symbol;
    //     prevSubTimeIntervalRef.current = subTimeInterval;
    // }, [symbol, subTimeInterval])

    // const handleSendSubscribe = (subscriptionKey) => {
    //     console.log('[ 订阅 ] >', 'subscribe', subscriptionKey)
    //     if (isConnected) {
    //         send({
    //             action: 'subscribe',
    //             symbol: subscriptionKey,
    //             marklist: [],
    //         })
    //     }
    // }
    // const handleSendUnsubscribe = (subscriptionKey) => {
    //     console.log('[ 取消订阅 ] >', 'unsubscribe', subscriptionKey)
    //     if (isConnected && symbol) {
    //         send({
    //             action: 'unsubscribe',
    //             symbol: subscriptionKey,
    //         })
    //     }
    // }

    useEffect(() => {
        // 切换symbol时，重新设置
        webViewInjector.setSymbol(symbol)
    }, [symbol])

    // 处理WebView消息
    const handleWebViewMessage = (event) => {
        try {
            const data = JSON.parse(event.nativeEvent.data)

            switch (data.type) {
                case 'LOG':
                    // 处理日志消息
                    // console.log(`[WebView ${data.level.toUpperCase()}] ${data.message}`, data.data)
                    switch (data.level) {
                        case 'error':
                            console.error(`[TradingView Error] ${data.message}`, data.data)
                            // 可以在这里添加错误上报逻辑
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
                    const { symbol: webSymbol, resolution, callback, subscriberUID } = data;
                    dispatch(setResolution(resolution))
                    pubsub.emit('onSubscribeStart', { resolution })

                    pubsub.on('pushKline', (message) => {
                        // console.log("message>>>>>>>>>>>>>>33", message);
                        webViewInjector.sendMessageToWeb(message)
                    })
                    break;
                case 'UNSUBSCRIBE_BARS':
                    const { unSubscriberUID } = data;
                    // handleSendUnsubscribe(`${sType}_${unsubscribeSubscriberUID.split('_')[0]}_${resolution}`)
                    // setCurrentSubscription(null)
                    console.log('UNSUBSCRIBE_BARS>>>>>>>>', unSubscriberUID);
                    break;
                default:
                    console.log('Unknown WebView message:', data)
            }
        } catch (error) {
            console.error('Failed to parse WebView message:', error)
            console.log('Raw message:', event.nativeEvent.data)
        }
    }

    // 重新加载图表
    const reloadChart = () => {
        setIsError(false)
        if (webViewRef.current) {
            webViewRef.current.reload()
        }
    }

    // 切换时间间隔
    const changeInterval = (newInterval) => {
        console.log('newInterval', newInterval)
        // webViewInjector.sendMessageToWeb(newInterval)
        // webViewInjector.setResolution(newInterval)
    }

    const handleLoadEnd = (event) => {
        // 在页面加载完成后，调用 WebViewInjector 的初始化方法
        if (!event.nativeEvent.loading) {
            // webViewInjector.init()
            webViewInjector.initTradingView({ symbol, interval, theme, sType })
        }
    }
    return (
        <View
            style={[
                styles.container,
                theme === 'dark' ? styles.darkContainer : styles.lightContainer,
            ]}
        >
            {/* 自定义工具栏 */}
            {/* <View style={styles.toolbar}>
                <Text
                    style={[
                        styles.symbolText,
                        theme === 'dark' ? styles.darkText : styles.lightText,
                    ]}
                >
                    {symbol.replace('BINANCE:', '')}
                </Text>

                <View style={styles.intervalContainer}>
                    {['1', '5', '15', '30', '60', 'D'].map((int) => (
                        <TouchableOpacity
                            key={int}
                            style={[
                                styles.intervalButton,
                                interval === int && styles.activeIntervalButton,
                                theme === 'dark' ? styles.darkButton : styles.lightButton,
                            ]}
                            onPress={() => changeInterval(int)}
                        >
                            <Text
                                style={[
                                    styles.intervalText,
                                    interval === int && styles.activeIntervalText,
                                    theme === 'dark' ? styles.darkText : styles.lightText,
                                ]}
                            >
                                {int}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <TouchableOpacity
                    style={styles.toolsButton}
                    onPress={() => setShowTools(!showTools)}
                >
                    <Text style={theme === 'dark' ? styles.darkText : styles.lightText}>•••</Text>
                </TouchableOpacity>
            </View> */}

            {/* 图表容器 */}
            <View style={styles.chartContainer}>

                {isError && (
                    <View style={styles.errorContainer}>
                        <Text style={styles.errorText}>图表加载失败</Text>
                        <TouchableOpacity style={styles.retryButton} onPress={reloadChart}>
                            <Text style={styles.retryText}>重试</Text>
                        </TouchableOpacity>
                    </View>
                )}

                <WebView
                    ref={webViewRef}
                    // source={{ 
                    //     uri: 'http://192.168.31.100:5501/assets/tradingview/tv_index.html'
                    // }}
                    source={uri}
                    javaScriptEnabled={true}
                    domStorageEnabled={true}
                    allowFileAccess={true}
                    allowUniversalAccessFromFileURLs={true}
                    mixedContentMode="always"
                    scalesPageToFit={true}
                    scrollEnabled={false}
                    nestedScrollEnabled={false}
                    startInLoadingState={true}
                    allowFileAccessFromFileURLs={true}
                    onShouldStartLoadWithRequest={() => true}
                    bounces={false}
                    originWhitelist={['*']}
                    overScrollMode="never"
                    onLoadEnd={handleLoadEnd}
                    onError={(error) => {
                        console.log('error', error)

                        // setIsError(true)
                    }}
                    onConsoleMessage={(message) => {
                        console.log('WebView Console:', message.message);
                    }}

                    onHttpError={(syntheticEvent) => {
                        const { nativeEvent } = syntheticEvent;
                        console.log('HTTP Error:', nativeEvent);
                    }}
                    onMessage={handleWebViewMessage}
                    style={[styles.webview, { height: CHART_HEIGHT }]}
                    containerStyle={{ backgroundColor: 'transparent' }}
                />
            </View>

            {/* 工具模态框 */}
            <Modal
                visible={showTools}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowTools(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setShowTools(false)}
                >
                    <View
                        style={[
                            styles.modalContent,
                            theme === 'dark' ? styles.darkModal : styles.lightModal,
                        ]}
                    >
                        <Text
                            style={[
                                styles.modalTitle,
                                theme === 'dark' ? styles.darkText : styles.lightText,
                            ]}
                        >
                            图表工具
                        </Text>
                        <TouchableOpacity style={styles.modalOption}>
                            <Text style={theme === 'dark' ? styles.darkText : styles.lightText}>
                                技术指标
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.modalOption}>
                            <Text style={theme === 'dark' ? styles.darkText : styles.lightText}>
                                绘图工具
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.modalOption}>
                            <Text style={theme === 'dark' ? styles.darkText : styles.lightText}>
                                切换主题
                            </Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        width: '100%',
        // borderRadius: 12,
        overflow: 'hidden',
        marginVertical: 8,
    },
    // darkContainer: {
    //     backgroundColor: '#1e222d',
    // },
    // lightContainer: {
    //     backgroundColor: '#f1f3f6',
    // },
    toolbar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        // borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.1)',
    },
    symbolText: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    darkText: {
        color: '#FFFFFF',
    },
    lightText: {
        color: '#000000',
    },
    intervalContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    intervalButton: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
        marginHorizontal: 2,
    },
    darkButton: {
        backgroundColor: '#363c4e',
    },
    lightButton: {
        backgroundColor: '#e0e3eb',
    },
    activeIntervalButton: {
        backgroundColor: '#2962FF',
    },
    intervalText: {
        fontSize: 12,
        fontWeight: '500',
    },
    activeIntervalText: {
        color: '#FFFFFF',
    },
    toolsButton: {
        padding: 6,
    },
    chartContainer: {
        position: 'relative',
        height: CHART_HEIGHT,
    },
    webview: {
        flex: 1,
        width: '100%',
        backgroundColor: 'transparent',
    },
    loadingContainer: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        zIndex: 10,
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
    },
    errorContainer: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        zIndex: 10,
    },
    errorText: {
        color: 'white',
        fontSize: 16,
        marginBottom: 16,
    },
    retryButton: {
        backgroundColor: '#2962FF',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 5,
    },
    retryText: {
        color: 'white',
        fontWeight: 'bold',
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContent: {
        width: width * 0.6,
        borderRadius: 12,
        padding: 16,
    },
    darkModal: {
        backgroundColor: '#1e222d',
    },
    lightModal: {
        backgroundColor: '#FFFFFF',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
        textAlign: 'center',
    },
    modalOption: {
        paddingVertical: 12,
        // borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.1)',
    },
})

export default TradingViewWebView
