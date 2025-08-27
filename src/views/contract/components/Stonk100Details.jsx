import React, { useRef, useState } from 'react'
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
const { width, height } = Dimensions.get('window')
const CHART_HEIGHT = height * 0.55 // 固定图表高度为屏幕高度的55%

export default function TradingViewChart({
    symbol = 'BINANCE:BTCUSDT',
    interval = '15',
    theme = 'light',
}) {
    const webViewRef = useRef(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isError, setIsError] = useState(false)
    const [showTools, setShowTools] = useState(false)
    const upColor = theme === 'dark' ? '#27ad75' : '#3b8356'
    const downColor = theme === 'dark' ? '#f0616d' : '#be3437'
    // TradingView图表HTML模板
    const tradingViewHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
  <title>TradingView Chart</title>
  <style>
    body, html { 
      margin: 0; 
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: ${theme === 'dark' ? '#131722' : '#FFFFFF'};
    }
    #tradingview_widget {
      width: 100%;
      height: 100%;
    }
    .loading {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 100%;
      color: ${theme === 'dark' ? '#FFFFFF' : '#000000'};
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
    }
  </style>
</head>
<body>
  <div id="tradingview_widget"></div>
  <script type="text/javascript" src="https://s3.tradingview.com/tv.js"></script>
  <script type="text/javascript">
    function initChart() {
      try {
        if (typeof TradingView === 'undefined') {
          setTimeout(initChart, 100);
          return;
        }

        new TradingView.widget({
          "autosize": true,
          "fullscreen": true,
          "symbol": "${symbol}",
          "interval": "${interval}",
          "timezone": "Etc/UTC",
          "theme": "${theme}",
          "style": "1",
          "locale": "en",
          
          "enable_publishing": false,
          "disabled_features": ["header_widget","volume_force_overlay","create_volume_indicator_by_default","legend","symbol_info"],
          "hide_top_toolbar": true,
          "allow_symbol_change": true,
          "hide_side_toolbar": true,
          "hide_legend": true,
          "container_id": "tradingview_widget",
          "overrides": {
           'paneProperties.background': "${theme === 'dark' ? '#000000' : '#ffffff'}", //买入边框颜色,
            "paneProperties.backgroundType": "solid",
            // 蜡烛图颜色配置
            "mainSeriesProperties.candleStyle.borderUpColor":"${upColor}", //买入边框颜色
            "mainSeriesProperties.candleStyle.wickUpColor":"${upColor}", //买入线条颜色
            "mainSeriesProperties.candleStyle.upColor":"${upColor}", //买入颜色
            "mainSeriesProperties.candleStyle.downColor":"${downColor}", //卖出颜色
            "mainSeriesProperties.candleStyle.borderDownColor": "${downColor}", //卖出边框颜色
            "mainSeriesProperties.candleStyle.wickDownColor":"${downColor}", //卖出线条颜色
           
            "paneProperties.legendProperties.showLegend": false,
            "scalesProperties.showLeftScale": false,
            "scalesProperties.showRightScale": true,
            "volumePaneSize": "tiny",
            "mainSeriesProperties.style": 7
          },
           "studies": ["Volume@tv-basicstudies"],
            "studies_overrides": {
                "volume.volume.paneSize": 20,
                "Volume.Volume.Plot.color.growing": "${upColor}",
                "Volume.Volume.Plot.color.falling": "${downColor}",
            }
        });

        // 发送成功加载消息到React Native
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'CHART_LOADED',
            symbol: "${symbol}",
            interval: "${interval}"
          }));
        }
      } catch (error) {
        // 发送错误消息到React Native
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'ERROR',
            message: error.message,
            stack: error.stack
          }));
        }
      }
    }

    // 初始化图表
    setTimeout(initChart, 50);
    
    // 错误处理
    window.addEventListener('error', function(e) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'WINDOW_ERROR',
          message: e.message,
          stack: e.error.stack
        }));
      }
    });
    window.abc = (pamars)=>{
        //alert(123)
        window.ReactNativeWebView.postMessage(JSON.stringify({
                        type: 'FUNCTION_RESULT',
                        result: '执行成功',
                        pamars:pamars
                    }));  
    }
  </script>
</body>
</html>
`

    // 处理WebView消息
    const handleWebViewMessage = (event) => {
        try {
            const data = JSON.parse(event.nativeEvent.data)

            switch (data.type) {
                case 'CHART_LOADED':
                    setIsLoading(false)
                    setIsError(false)
                    console.log('TradingView chart loaded successfully')
                    break
                case 'ERROR':
                case 'WINDOW_ERROR':
                    setIsLoading(false)
                    setIsError(true)
                    console.error('Chart error:', data.message)
                    break
                default:
                    console.log('WebView message:', data)
            }
        } catch (error) {
            console.log('Non-JSON message:', event.nativeEvent.data)
        }
    }

    // 重新加载图表
    const reloadChart = () => {
        setIsLoading(true)
        setIsError(false)
        if (webViewRef.current) {
            webViewRef.current.reload()
        }
    }

    // 切换时间间隔
    const changeInterval = (newInterval) => {
        if (webViewRef.current) {
            // 这里可以通过注入JavaScript来改变图表间隔
            const injectCode = `
        if (typeof tvWidget !== 'undefined') {
          tvWidget.chart().setResolution('${newInterval}');
        }
        if (typeof abc !== 'undefined') {
          abc(window.tvWidget)
        } 
        true;
      `
            webViewRef.current.injectJavaScript(injectCode)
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
            <View style={styles.toolbar}>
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
            </View>

            {/* 图表容器 */}
            <View style={styles.chartContainer}>
                {isLoading && (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator
                            size="large"
                            color={theme === 'dark' ? '#26a69a' : '#2962FF'}
                        />
                        <Text
                            style={[
                                styles.loadingText,
                                theme === 'dark' ? styles.darkText : styles.lightText,
                            ]}
                        >
                            加载图表中...
                        </Text>
                    </View>
                )}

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
                    source={{ html: tradingViewHtml }}
                    javaScriptEnabled={true}
                    domStorageEnabled={true}
                    allowFileAccess={true}
                    allowUniversalAccessFromFileURLs={true}
                    mixedContentMode="always"
                    scalesPageToFit={true}
                    scrollEnabled={false}
                    nestedScrollEnabled={false}
                    startInLoadingState={true}
                    bounces={false}
                    overScrollMode="never"
                    onLoadEnd={() => setIsLoading(false)}
                    onError={() => {
                        setIsLoading(false)
                        setIsError(true)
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
    darkContainer: {
        backgroundColor: '#1e222d',
    },
    lightContainer: {
        backgroundColor: '#f1f3f6',
    },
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
