// WebViewInjector.js
import { Platform } from 'react-native'
class WebViewInjector {
    constructor(webViewRef) {
        this.webViewRef = webViewRef
        this.platfrom = Platform.OS == 'ios' ? 'ios' : 'android'
    }

    // 初始化方法：先注入脚本，然后初始化图表
    init() {
        // 先注入TradingView脚本
        this.inject(this.getInitScript())
    }

    // 初始化TradingView图表
    initTradingView(config = {}) {
        // symbol = options.symbol || 'AAPL',
        // interval = options.interval || '15',
        // dataUrl = options.dataUrl || getParameterByName('dataUrl') || 'https://demo-feed-data.tradingview.com',
        // theme = options.theme || 'dark',
        // locale = options.locale || 'en',
        // datafeed = options.datafeed || new Datafeeds.UDFCompatibleDatafeed(dataUrl),
        // upColor = options.upColor || '#26a69a',
        // downColor = options.downColor || '#ef5350',
        // showBuySell = options.showBuySell || false,
        // showBuyText = options.showBuyText || '买入',
        // showSellText = options.showSellText || '卖出',
        console.log('config>>>>>>>>>>>>>>', config)

        const tradingviewConfig = {
            ...config,
            symbol: config.symbol || 'AAPL',
            interval: config.interval || '15',
            theme: config.theme || 'light',
            upColor: '#26a69a',
            downColor: '#ef5350',
            sType: config.type || 1,
            platfrom: this.platfrom,
            //   baseUrl: 'https://api9528mystks.mystonks.org',
            baseUrl: 'https://api9528mystks.mystonks.org',
            //   showBuySell: true,
            //   datafeed: datafeed,
        }

        const code = this.getInitTradingView(tradingviewConfig)

        this.inject(code)
    }

    // 设置图表分辨率
    setResolution(interval) {
        const code = `
            try {
               window.tvWidget.onChartReady(() => {
                        console.log("tvWidget",tvWidget)
                      tvWidget.chart().setResolution('${interval}', () => {
                    if (window.ReactNativeWebView) {
                        window.ReactNativeWebView.postMessage(JSON.stringify({
                            type: 'RESOLUTION_CHANGED',
                            interval: '${interval}',
                            tvWidget:tvWidget
                        }));
                    }
                });
                    });
            } catch (error) {
                window.ReactNativeWebView.postMessage(
                    JSON.stringify({
                        type: 'RESOLUTION_CHANGED',
                        interval: '${interval}',
                        error:error.message,
                    }),
                )
            }

            if (window.tvWidget) {
                tvWidget.chart().setResolution('${interval}', () => {
                    if (window.ReactNativeWebView) {
                        window.ReactNativeWebView.postMessage(JSON.stringify({
                            type: 'RESOLUTION_CHANGED',
                            interval: '${interval}'
                        }));
                    }
                });
                 
            }
                
            true;
        `
        this.inject(code)
    }
    // setSymbol
    setSymbol(symbol) {
        const code = `
            if (window.tvWidget) {
                tvWidget.chart().setSymbol('${symbol}');
            }
            true;
        `
        this.inject(code)
    }
    // 调用特定函数
    callFunction(fnName, params = {}) {
        const code = `
            if (typeof ${fnName} === 'function') {
                ${fnName}(${JSON.stringify(params)});
            }
            true;
        `
        this.inject(code)
    }

    // 通用注入方法
    inject(code) {
        if (this.webViewRef.current) {
            this.webViewRef.current.injectJavaScript(code)
        }
    }

    sendMessageToWeb = (message) => {
        if (this.webViewRef.current) {
            this.webViewRef.current.postMessage(JSON.stringify(message))
        }
    }
    // 获取所有需要初始化的脚本
    getInitScript() {
        return `
            (function() {
                const scriptUrl = 'https://s3.tradingview.com/tv.js';
                const script = document.createElement('script');
                script.type = 'text/javascript';
                script.src = scriptUrl;
                
                script.onload = () => {
                    console.log('TradingView 脚本加载完成。');
                    // 向React Native发送脚本加载完成的消息
                    window.ReactNativeWebView.postMessage(JSON.stringify({ 
                        type: 'Script_Loaded', 
                        payload: { scriptUrl: scriptUrl } 
                    }));
                };

                script.onerror = (error) => {
                    console.error('TradingView 脚本加载失败:', error);
                    window.ReactNativeWebView.postMessage(JSON.stringify({ 
                        type: 'scriptLoadError', 
                        payload: { error: error.message } 
                    }));
                };

                // 将脚本添加到 head 标签，而不是 body
                document.head.appendChild(script);
            })();

            true;
        `
    }

    getInitTradingView(options) {
        return `
            try {
                if (typeof initOnReady === "function") {   
                    initOnReady(${JSON.stringify(options)});     
                } else {
                    console.error('initChart function not found on window object.');
                }
            } catch(e) {
                console.error('Error injecting JavaScript:', e);
            }
            true; // 返回 true 以确保注入成功
        `
    }
    // 切换周期
    switchInterval(interval) {
        const intervalMap = {
            '1分': '1',
            '3分': '3',
            '5分': '5',
            '15分': '15',
            '30分': '30',
            '45分': '45',
            '1小时': '60',
            '2小时': '120',
            '3小时': '180',
            '4小时': '240',
            日线: '1D',
            周线: '1W',
            月线: '1M',
        }
        console.log('hhhhhhhhhhhhhhhhhh', interval)

        this.setResolution(intervalMap[interval])
    }
}

export default WebViewInjector
