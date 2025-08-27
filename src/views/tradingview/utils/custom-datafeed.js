import { stockhomeNewKline } from '@/api/us-trade.js'
// import MyWebSocket from '@/view/us-trading/utils/websocket.js'
// import store from '@/store' // 导入 store 实例

function timeFormat(time) {
    if (time == '1' || time == '5' || time == '15' || time == '30' || time == '45') {
        return {
            timespan: time + 'm',
            multiplier: time,
        }
    } else if (time == '60') {
        return {
            timespan: '1h',
            multiplier: 1,
        }
    } else if (time == '240') {
        return {
            timespan: '4h',
            multiplier: 1,
        }
    } else if (time == '1D') {
        return {
            timespan: '1d',
            multiplier: 1,
        }
    } else if (time == '120') {
        return {
            timespan: '1W',
            multiplier: 1,
        }
    }
}
export default class CustomDataFeed {
    constructor() {
        this.sType = 1
        this.resolutionSub = null
        this.resolution = null
        this.lastBarsCache = null
    }
    /**
     * TradingView onReady 方法
     * @param {Function} callback - 回调函数，通知 TradingView 数据源已准备就绪
     */
    onReady(callback) {
        setTimeout(() => {
            console.log('onReady')
            callback({
                exchanges: [], // 交易所信息（可为空）
                symbols_types: [], // 资产类别（可为空）
                // supported_resolutions: ['1', '5', '15', '30', '60', 'D'], // 支持的时间周期
                // supports_marks: true, // 是否支持标记（例如笔记）
                // supports_timescale_marks: true, // 是否支持时间轴标记
            })
        }, 0)
    }

    /**
     * TradingView resolveSymbol 方法
     * 用于解析交易对信息
     * @param {string} symbolName - 交易对名称
     * @param {Function} onResolve - 解析成功的回调
     * @param {Function} onError - 解析失败的回调
     */
    resolveSymbol(symbolName, onResolve, onError) {
        setTimeout(() => {
            onResolve({
                // name: '333', // 交易对名称，例如 BTC/USDT
                ticker: symbolName, // TradingView 内部标识
                // description: tokenDetailInfo.symbol,
                minmov: 1, // 最小价格变动单位
                minmov2: 0,
                pricescale: 100000, // 价格缩放，100 表示两位小数（1 USDT = 100）
                has_intraday: true, // 是否支持分钟级数据
                has_daily: true, // 是否支持日线数据
                // has_weekly_and_monthly: true, // 是否支持周线/月线
                // intraday_multipliers: ['1', '5', '15', '30', '60', '240'], // 支持的分钟级别
                // supported_resolutions: ['1', '5', '15', '30', '60', 'D'], // 可选时间周期
                session: '24x7', // 交易时段，24小时开放
                volume_precision: 6, // 成交量精度
                // timezone: 'Asia/Shanghai', // 时区
            })
        }, 0)
    }

    /**
     * TradingView getBars 方法
     * 获取历史 K 线数据
     * @param {Object} symbolInfo - 交易对信息
     * @param {string} resolution - 时间周期
     * @param {number} from - 起始时间戳（秒）
     * @param {number} to - 结束时间戳（秒）
     * @param {Function} onResult - 成功回调，返回 K 线数据
     * @param {Function} onError - 失败回调
     */
    // symbolInfo, resolution, periodParams, onHistoryCallback, onErrorCallback
    async getBars(symbolInfo, resolution, periodParams, onResult, onError) {
        // /chart/{token}
        if (this.resolution != timeFormat(resolution).timespan) {
            this.pageNum = 1
        }
        this.resolution = timeFormat(resolution).timespan
        // console.log(
        //     symbolInfo,
        //     resolution,
        //     periodParams,
        //     'symbolInfo, resolution, periodParams, onResult'
        // )
        const res = await stockhomeNewKline({
            symbol: symbolInfo.ticker,
            kType: this.resolution,
            sType: (symbolInfo?.ticker || '').includes('.HK')
                ? 2
                : (symbolInfo?.ticker || '').includes('USDT')
                ? 3
                : 1,
            pageIndex: this.pageNum,
            pageSize: 600,
        })
        let bars = []
        if (res.data) {
            for (let i = 0; i < res.data.length; i++) {
                const bar = res.data[i]
                bars.push({
                    open: Number(bar.o),
                    high: Number(bar.h),
                    low: Number(bar.l),
                    close: Number(bar.c),
                    time: bar.t,
                    volume: Number(bar.v),
                })
            }
            bars.sort((a, b) => a.time - b.time)
        }
        this.pageNum++
        onResult(bars, { noData: bars.length === 0 })
        // onResult(bars)
    }

    subscribeBars(symbolInfo, resolution, onRealtimeCallback, subscriberUID) {
        console.log("订阅数据");
        
        // eventBus.emit('onSubscribeStart', { resolution })
        // eventBus.on('getLatestPrice', (data) => {
        //     const bar = {
        //         time: data.time,
        //         open: Number(data.open),
        //         high: Number(data.high),
        //         low: Number(data.low),
        //         close: Number(data.close),
        //         volume: Number(data.volume),
        //     }

        //     this.lastBarsCache = bar
        //     onRealtimeCallback(bar)
            
        // })
    }

    /**
     * TradingView unsubscribeBars 方法
     * 取消订阅实时数据
     * @param {string} listenerGuid - 监听 ID
     */
    unsubscribeBars() {}
}
