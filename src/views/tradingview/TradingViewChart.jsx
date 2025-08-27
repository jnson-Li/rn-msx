import React, { useRef } from 'react';
import { WebView } from 'react-native-webview';


export default function TradingViewChart({ props }) {
    const webViewRef = useRef(null);

  // 数据获取函数 - 在 RN 端实现
  const fetchKlineData = async (symbol, resolution, from, to) => {
    try {
      const res = await stockhomeNewKline({
        symbol,
        kType: resolution,
        sType: symbol.includes('.HK') ? 2 : symbol.includes('USDT') ? 3 : 1,
        pageIndex: 1,
        pageSize: 600,
        from,
        to,
      });
      
      return res.data || [];
    } catch (error) {
      console.error('fetchKlineData error:', error);
      return [];
    }
  };

  // WebView 消息处理
  const handleMessage = async (event) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      
      switch (message.type) {
        case 'GET_BARS':
          const { symbol, resolution, from, to, requestId } = message;
          const klineData = await fetchKlineData(symbol, resolution, from, to);
          
          // 转换数据格式
          const bars = klineData.map(bar => ({
            time: Number(bar.t),
            open: Number(bar.o),
            high: Number(bar.h),
            low: Number(bar.l),
            close: Number(bar.c),
            volume: Number(bar.v || 0),
          })).sort((a, b) => a.time - b.time);

          // 发送数据回 WebView
          webViewRef.current?.postMessage(JSON.stringify({
            type: 'BARS_RESPONSE',
            requestId,
            data: bars,
            noData: bars.length === 0
          }));
          break;

        case 'LOG':
          // 处理来自 WebView 的日志
          console.log(`[WebView-${message.level}]`, message.message, ...message.data);
          break;
      }
    } catch (error) {
      console.error('Message handling error:', error);
    }
  };

  // 初始化图表
  const initChart = () => {
    const config = {
      symbol: 'AAPL',
      interval: '15',
      theme: 'dark',
      locale: 'en',
      upColor: '#26a69a',
      downColor: '#ef5350',
    };

    webViewRef.current?.postMessage(JSON.stringify({
      type: 'INIT_CHART',
      config
    }));
  };

  const htmlContent = `
    <!DOCTYPE HTML>
    <html>
    <head>
        <title>TradingView Chart</title>
        <meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=1.0,minimum-scale=1.0">
        <script type="text/javascript" src="charting_library/charting_library.standalone.js"></script>
    </head>
    <body style="margin:0px;">
        <div id="tv_chart_container"></div>
        
        <script>
        // ===== WebView 内的 DataFeed 实现 =====
        class ReactNativeDataFeed {
            constructor() {
                this.requestId = 0;
                this.pendingRequests = new Map();
            }

            onReady(callback) {
                setTimeout(() => {
                    callback({
                        exchanges: [],
                        symbols_types: [],
                        supported_resolutions: ['1', '5', '15', '30', '60', '240', '1D', '1W'],
                        supports_marks: false,
                        supports_timescale_marks: false,
                        supports_time: true,
                    });
                }, 0);
            }

            resolveSymbol(symbolName, onResolve, onError) {
                setTimeout(() => {
                    onResolve({
                        ticker: symbolName,
                        name: symbolName,
                        description: symbolName,
                        type: 'stock',
                        session: '24x7',
                        timezone: 'Etc/UTC',
                        exchange: '',
                        minmov: 1,
                        pricescale: 100000,
                        has_intraday: true,
                        has_daily: true,
                        has_weekly_and_monthly: true,
                        supported_resolutions: ['1', '5', '15', '30', '60', '240', '1D', '1W'],
                        volume_precision: 6,
                        data_status: 'streaming',
                    });
                }, 0);
            }

            getBars(symbolInfo, resolution, from, to, onHistoryCallback, onErrorCallback) {
                const requestId = ++this.requestId;
                
                // 存储回调函数
                this.pendingRequests.set(requestId, {
                    onHistoryCallback,
                    onErrorCallback
                });

                // 发送请求到 React Native
                if (window.ReactNativeWebView) {
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                        type: 'GET_BARS',
                        requestId,
                        symbol: symbolInfo.ticker,
                        resolution,
                        from,
                        to
                    }));
                } else {
                    onErrorCallback('React Native bridge not available');
                }
            }

            subscribeBars(symbolInfo, resolution, onRealtimeCallback, subscriberUID) {
                // 实时数据订阅逻辑
                console.log('subscribeBars:', symbolInfo.ticker, resolution);
            }

            unsubscribeBars(subscriberUID) {
                console.log('unsubscribeBars:', subscriberUID);
            }

            // 处理来自 React Native 的响应
            handleBarsResponse(data) {
                const request = this.pendingRequests.get(data.requestId);
                if (request) {
                    this.pendingRequests.delete(data.requestId);
                    request.onHistoryCallback(data.data, { noData: data.noData });
                }
            }
        }

        // 全局 DataFeed 实例
        let dataFeed = null;

        // 消息监听器
        window.addEventListener('message', (event) => {
            try {
                const message = JSON.parse(event.data);
                
                switch (message.type) {
                    case 'INIT_CHART':
                        initChart(message.config);
                        break;
                    case 'BARS_RESPONSE':
                        if (dataFeed) {
                            dataFeed.handleBarsResponse(message);
                        }
                        break;
                }
            } catch (error) {
                console.error('Message parsing error:', error);
            }
        });

        function initChart(config) {
            dataFeed = new ReactNativeDataFeed();
            
            const widget = new TradingView.widget({
                autosize: true,
                fullscreen: true,
                symbol: config.symbol,
                interval: config.interval,
                container: "tv_chart_container",
                datafeed: dataFeed,
                library_path: "charting_library/",
                locale: config.locale,
                timezone: 'Etc/UTC',
                theme: config.theme,
                disabled_features: [
                    "volume_force_overlay",
                    "left_toolbar",
                    "timeframes_toolbar",
                    "header_symbol_search",
                    "header_screenshot",
                    "header_undo_redo",
                ],
                overrides: {
                    "mainSeriesProperties.candleStyle.upColor": config.upColor,
                    "mainSeriesProperties.candleStyle.downColor": config.downColor,
                }
            });

            widget.onChartReady(() => {
                console.log('Chart ready!');
            });
        }
        </script>
    </body>
    </html>
  `;

  return (
    <WebView
      ref={webViewRef}
      source={{ html: htmlContent }}
      onMessage={handleMessage}
      onLoad={initChart}
      javaScriptEnabled={true}
      domStorageEnabled={true}
      mixedContentMode="compatibility"
    />
  );
}
