import React from 'react'
import { View, StyleSheet } from 'react-native'
import { WebView } from 'react-native-webview'

export default function Stonk100Details({ handleTradePress }) {
    const tradingViewHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TradingView Widget</title>
  <style>
    body, html { 
      margin: 0; 
      padding: 0;
      height: 100%;
      width: 100%;
    }
    #tradingview_12345 {
      height: 100vh;
      width: 100vw;
    }
  </style>
</head>
<body>
  <div id="tradingview_12345"></div>
  
 <script src="https://s3.tradingview.com/tv.js"></script>
  <script>
    setTimeout(function() {
      new TradingView.widget({
        "autosize": true,
        "symbol": "NASDAQ:AAPL",
        "interval": "D",
        "timezone": "Etc/UTC",
        "theme": "light",
        "style": "1",
        "locale": "en",
        "toolbar_bg": "#f1f3f6",
        "enable_publishing": false,
        "hide_top_toolbar": false,
        "allow_symbol_change": true,
        "container_id": "tradingview_12345",
        "studies_overrides": {}
      });
    }, 500); //  增加延迟确保tv.js完全加载
  </script>
  <script>
  // 调试代码
  window.onerror = function(message, source, lineno, colno, error) {
    window.ReactNativeWebView.postMessage(JSON.stringify({
      type: 'ERROR',
      message: message,
      stack: error?.stack
    }));
  };

  // 检查TradingView对象是否加载
  function checkTV() {
    if (typeof TradingView === 'undefined') {
      window.ReactNativeWebView.postMessage('TradingView lib not loaded');
      return false;
    }
    return true;
  }

  // 分步初始化
  function initTradingView() {
    if (!checkTV()) {
      setTimeout(initTradingView, 200);
      return;
    }
    
    try {
      new TradingView.widget({/* 配置 */});
      window.ReactNativeWebView.postMessage('TradingView initialized');
    } catch (e) {
      window.ReactNativeWebView.postMessage('Init error: ' + e.message);
    }
  }
  
  setTimeout(initTradingView, 300);
</script>
</body>
</html>
`

    return (
        <View style={styles.container}>
            <WebView
                source={{ html: tradingViewHtml }}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                allowFileAccess={true}
                allowUniversalAccessFromFileURLs={true}
                mixedContentMode="always"
                originWhitelist={['*']}
                onMessage={(event) => console.log(event.nativeEvent.data)}
                onError={(syntheticEvent) =>
                    console.log('WebView error: ', syntheticEvent.nativeEvent)
                }
                onLoadEnd={() => console.log('WebView loaded')}
                style={{ flex: 1 }}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        width: '100%',
        backgroundColor: 'red',
    },
    webview: {
        flex: 1,
        width: '100%',
    },
})
