import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { ActivityIndicator, StyleSheet, View, Platform } from 'react-native'
import { KLineChart, KLineState, IndexdDrawType, VolChartType } from 'rn-kline'
import type { KLineChartRef, KLineChartProps } from 'rn-kline'
import { type IPeriod } from './config'
import { getKLineData, getKlineHistory } from '@/api/us-trade'
import { getFuturesKlineHistory } from '@/api/contract'
import contractV2SocketGateway from '@/features/trade/shared/services/contractV2SocketGateway'
import { useSpotTicker } from '@/views/spot-details/hooks/useSpotTicker'
import { useSpotOrderBook } from '@/views/spot-details/hooks/useSpotOrderBook'
import AlignAndroidText from '@/components/AlignAndroidText'
import AppText from '@/components/AppText'
import { KLinePeriod } from './components/KLinePeriod'
import { KLineLocale } from './components/KLineLocale'
import { dateTimeFormatter } from './config'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import { useSelector, useDispatch } from 'react-redux'
import { emitter } from '@/utils/bus'
import { vars } from 'nativewind'
import { useIsFocused } from '@react-navigation/native'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

export interface KLineItem {
    /** 秒时间戳 */
    id: Number
    /** 开盘价 */
    open: Number
    /** 最高价 */
    high: Number
    /** 最低价 */
    low: Number
    /** 收盘价 */
    close: Number
    /** 成交量 */
    vol: Number
    time?: Number
}

const normalizeSymbol = (value?: string) => String(value || '').replace(/\.M$/i, '')
const isKlineMessageForSymbol = (message: any, symbol?: string) => {
    const targetSymbol = normalizeSymbol(symbol)
    const messageSymbol = String(message?.symbol || '')

    if (!targetSymbol || !messageSymbol) return false

    return (
        messageSymbol.includes(`_${targetSymbol}_`) ||
        normalizeSymbol(messageSymbol) === targetSymbol ||
        messageSymbol.includes(targetSymbol)
    )
}

const getFixedDarkTheme = (priceColorConfig: any = {}) =>
    vars({
        '--bg-color': '#000000',
        '--color-text': '#ffffff',
        '--color-text-subtle': 'rgba(255, 255, 255, 0.5)',
        '--color-text-up': priceColorConfig.upColor || '#00C805',
        '--color-text-down': priceColorConfig.downColor || '#FF5000',
        '--color-background-primary100': '#333333',
        '--color-border-line': 'rgba(255, 255, 255, 0.12)',
    })

const getFixedDarkColors = (priceColorConfig: any = {}) => ({
    background: '#000000',
    text: '#ffffff',
    gridLine: '#3d3a3a',
    upText: priceColorConfig.upColor || '#00C805',
    downText: priceColorConfig.downColor || '#FF5000',
})

const IOS_CANDLE_WIDTH = 6
/** 成交量轴/图例格式，与 iOS 默认 volFormatter 语义一致（大数显示 K/M） */
const VOL_FORMATTER = '%.2f'
/** 主图 MA / MACD 副图图例配色（与页面统一，避免 Android 使用 rn-kline 内置默认色） */
const KLINE_MA1_COLOR = '#FF59C5'
const KLINE_MA2_COLOR = '#AB6EF5'
const KLINE_MA3_COLOR = '#FAAD14'
const WEEK_START_UTC_MONDAY_SEC = 4 * 86400
/** MA/BOLL 图例距主图区域上边缘（rn-kline: mainLegendMarginTop） */
const KLINE_MAIN_LEGEND_MARGIN_TOP = proportionalVerticalScale(8)

export function KLinePage({
    symbol,
    type,
    isContract = false,
    pricePrecision,
    // 传入 true 时使用新的历史K线接口（GET /api/v1/kline，升序返回）；不传则走老接口
    useNewKlineApi = false,
    // 传入 true 时走合约 WS v2：历史用 /api/futures/kline，实时用 v2 的 @kline_{interval} 流
    contractWsV2 = false,
}) {
    const { t, i18n } = useTranslation()
    const isFocused = useIsFocused()
    const [loading, setLoading] = useState(true)
    // const [period, setPeriod] = useState<IPeriod>('15m')
    const { period, priceColorConfig } = useSelector((state) => state.user)
    const fixedDarkTheme = useMemo(() => getFixedDarkTheme(priceColorConfig), [priceColorConfig])
    const fixedDarkColors = useMemo(() => getFixedDarkColors(priceColorConfig), [priceColorConfig])
    /** MA/BOLL 图例距图表左边缘（rn-kline: legendMarginLeft，逻辑 dp/pt） */
    const legendMarginLeft = useMemo(() => proportionalScale(20), [])

    const [kLineState, setKLineState] = useState(KLineState.K_LINE)
    const [goodsRWA, setGoodsRWA] = useState<any>({})
    const kLineRef = useRef<KLineChartRef>(null)
    const lastId = useRef<number>(null)
    const isLoadingHistory = useRef(false)
    const updateId = useRef(0)
    const requestSeqRef = useRef(0)
    const chartKey = `${normalizeSymbol(symbol)}-${String(type)}-${period}`

    const klineDataFormatter = (res: any) => {
        const arr = res.data
        const len = arr.length
        const newData = new Array(len)

        for (let i = len - 1, j = 0; i >= 0; i--, j++) {
            const it = arr[i]
            const v = +it.v
            const o = +it.o
            const h = +it.h
            const c = +it.c
            const l = +it.l
            const t = it.t

            newData[j] = {
                vol: v,
                open: o,
                high: h,
                close: c,
                low: l,
                id: t / 1000,
                time: t / 1000,
            }
        }
        return newData
    }

    // 新接口（/api/v1/kline）已按时间升序返回，字段同为 {t,o,h,l,c,v}，直接顺序映射，无需反转
    const klineDataFormatterAsc = (res: any) => {
        const arr = res.data
        const len = arr.length
        const newData = new Array(len)

        for (let i = 0; i < len; i++) {
            const it = arr[i]
            const t = it.t

            newData[i] = {
                vol: +it.v,
                open: +it.o,
                high: +it.h,
                close: +it.c,
                low: +it.l,
                id: t / 1000,
                time: t / 1000,
            }
        }
        return newData
    }
    const periodToSec = (p: string) => {
        if (p === 'time' || p === '1m') return 60
        if (p === '5m') return 300
        if (p === '15m') return 900
        if (p === '30m') return 1800

        if (p === '1h') return 3600
        if (p === '4h') return 14400

        if (p === '1d') return 86400
        if (p === '1w') return 604800

        // 月、年用「近似值」
        if (p === '1mo') return 2592000 // 30 天
        if (p === '1y') return 31536000 // 365 天

        return 60
    }

    // 把任意秒时间戳对齐到该周期的 K 线桶起点（或桶时间）
    const toBucketId = (tsSec: number, period: string) => {
        if (period === '1mo') {
            const date = new Date(tsSec * 1000)
            return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1) / 1000
        }

        if (period === '1y') {
            const date = new Date(tsSec * 1000)
            return Date.UTC(date.getUTCFullYear(), 0, 1) / 1000
        }

        if (period === '1w') {
            return (
                Math.floor((tsSec - WEEK_START_UTC_MONDAY_SEC) / periodToSec(period)) *
                    periodToSec(period) +
                WEEK_START_UTC_MONDAY_SEC
            )
        }

        const step = periodToSec(period)
        return Math.floor(tsSec / step) * step
    }

    const initKLineList = async () => {
        const requestSeq = ++requestSeqRef.current

        if (!symbol) {
            setLoading(true)
            return
        }
        setLoading(true)
        try {
            const interval = period == 'time' ? '1m' : period
            // contractWsV2 走合约 v2 历史接口；useNewKlineApi 走数字货币现货新接口；否则老接口
            const res = contractWsV2
                ? await getFuturesKlineHistory({
                      symbol: symbol,
                      interval,
                      limit: 600,
                  })
                : useNewKlineApi
                  ? await getKlineHistory({
                        symbol: symbol,
                        interval,
                        limit: 600,
                    })
                  : await getKLineData({
                        symbol: symbol,
                        kType: interval,
                        sType: type,
                        pageIndex: 1,
                        pageSize: 600,
                    })
            if (requestSeq !== requestSeqRef.current) return
            // console.log('[ k线数据res ] >', res.data)
            if (!res || !res.data || !res.data.length) {
                kLineRef.current?.resetData([], true, Platform.OS !== 'android')
                return
            }
            // v2 与现货新接口都返回升序 {t,o,h,l,c,v}，直接顺序映射
            const newData =
                contractWsV2 || useNewKlineApi
                    ? klineDataFormatterAsc(res)
                    : klineDataFormatter(res)
            kLineRef.current?.resetData(newData, true, Platform.OS !== 'android')
        } catch (err) {
            if (requestSeq !== requestSeqRef.current) return
            console.error('[ K线数据加载失败 ] >', err)
        } finally {
            if (requestSeq === requestSeqRef.current) {
                setLoading(false)
            }
        }
    }

    // 根据当前币种获取精度
    const getPriceFormatter = useCallback(() => {
        const precision = pricePrecision ?? 2 // 默认4位
        return `%.${precision}f`
    }, [pricePrecision])

    // const simulationUpdate = () => {
    //     if (isLoadingHistory.current) return
    //     let diff = 0
    //     const list = kLineRef.current?.getData()
    //     if (!list || !list.length) return
    //     if (list.length >= 2) {
    //         diff = list[1]!.id - list[0]!.id
    //     }
    //     if (diff < 0) {
    //         diff = Math.abs(diff)
    //     }
    //     const item = list.pop()
    //     if (!item) return
    //     updateId.current += 1
    //     const rate = Number((Math.random() / 1000).toFixed(3))
    //     if (updateId.current % 2) {
    //         item.open -= Math.ceil(item.open * rate)
    //         item.high -= Math.ceil(item.high * rate)
    //         item.low -= Math.ceil(item.low * rate)
    //         item.close -= Math.ceil(item.close * rate)
    //         item.vol -= Math.ceil(item.vol * rate)
    //     } else {
    //         item.open += Math.ceil(item.open * rate)
    //         item.high += Math.ceil(item.high * rate)
    //         item.low += Math.ceil(item.low * rate)
    //         item.close += Math.ceil(item.close * rate)
    //         item.vol += Math.ceil(item.vol * rate)
    //     }
    //     const updateTime = item.id + diff
    //     const now = Math.ceil(Date.now() / 1000)
    //     if (updateTime < now) {
    //         item.id = updateTime
    //         console.log('addNewData', dayjs(item.id * 1000).format('YYYY-MM-DD HH:mm'), item)
    //         kLineRef.current?.addNewData(item)
    //     } else {
    //         console.log('changeItem', item)
    //         kLineRef.current?.changeItem(list.length - 1, item)
    //     }
    // }

    const goodsWebSocket = () => {
        if (!isFocused) return
        if (Object.keys(goodsRWA)?.length < 1 || !goodsRWA.close || loading) return
        const list = kLineRef.current?.getData()
        if (!list || list.length < 1) return

        const tsSec = Math.floor(Number(goodsRWA.timestamp) / 1000)
        const bucketId = toBucketId(tsSec, period === 'time' ? '1m' : period)

        const newgoodsRWA = {
            vol: Number(goodsRWA.volume),
            open: Number(goodsRWA.open),
            high: Number(goodsRWA.high),
            close: Number(goodsRWA.close),
            low: Number(goodsRWA.low),
            id: bucketId,
            time: bucketId,
        }

        const currentIndex = list.findIndex((item) => {
            const itemId = Number(item?.id)

            return (
                Number.isFinite(itemId) &&
                toBucketId(itemId, period === 'time' ? '1m' : period) === newgoodsRWA.id
            )
        })

        if (currentIndex >= 0) {
            if (currentIndex === list.length - 1) {
                kLineRef.current?.changeLast(newgoodsRWA)
                return
            }

            kLineRef.current?.changeItem(currentIndex, newgoodsRWA)
            return
        }

        const last = list[list.length - 1]
        const lastId = Number(last?.id)

        if (newgoodsRWA.id === lastId) {
            kLineRef.current?.changeLast(newgoodsRWA)
            return
        }

        // ✅ 新桶：严格只允许 +1 桶（防止乱序/跳桶）
        const step = periodToSec(period === 'time' ? '1m' : period)
        const expectedNext = lastId + step

        if (newgoodsRWA.id === expectedNext) {
            kLineRef.current?.addNewData(newgoodsRWA)
            return
        }

        if (
            (period === '1d' || period === '1w' || period === '1mo' || period === '1y') &&
            newgoodsRWA.id > lastId
        ) {
            kLineRef.current?.addNewData(newgoodsRWA)
            return
        }

        // ✅ 如果直接跳了多个桶：补洞（可选但强烈建议）
        if (newgoodsRWA.id > expectedNext) {
            // 方案A：直接拉一次缺失区间（推荐）
            // 方案B：先用 last close 造“空K”补齐，再 addNewData 真K
            // 先简单处理：不直接 add，避免乱序；你可以在这里触发补数据
            return
        }

        // newgoodsRWA.id < last.id：乱序包，直接丢弃
    }

    // 新接口模式：用 spot WS 的 ticker 最新价更新「最后一根」K线
    // 新 WS 没有逐根 K线推送，只有 ticker(最新价)，因此仅维护当前桶的 close/high/low
    const applyRealtimePriceToChart = (priceRaw: any) => {
        if (!isFocused || loading) return
        const price = Number(priceRaw)
        if (!Number.isFinite(price) || price <= 0) return

        const list = kLineRef.current?.getData()
        if (!list || list.length < 1) return

        const p = period === 'time' ? '1m' : period
        const nowSec = Math.floor(Date.now() / 1000)
        const bucketId = toBucketId(nowSec, p)

        const last = list[list.length - 1]
        const lastId = Number(last?.id)
        if (!Number.isFinite(lastId)) return

        // 同一根：更新收盘价并维护当根高低
        if (bucketId === lastId) {
            const updatedItem = {
                vol: Number(last.vol) || 0,
                open: Number(last.open),
                high: Math.max(Number(last.high), price),
                low: Math.min(Number(last.low), price),
                close: price,
                id: lastId,
                time: lastId,
            }
            kLineRef.current?.changeLast(updatedItem)
            return
        }

        // 新桶：开盘=最高=最低=收盘=最新价
        const step = periodToSec(p)
        const isNextBucket = bucketId === lastId + step
        const isNewerBigBucket =
            (p === '1d' || p === '1w' || p === '1mo' || p === '1y') && bucketId > lastId

        if (isNextBucket || isNewerBigBucket) {
            const newItem = {
                vol: 0,
                open: price,
                high: price,
                low: price,
                close: price,
                id: bucketId,
                time: bucketId,
            }
            kLineRef.current?.addNewData(newItem)
        }
    }

    // 合约 v2：用 @kline_{interval} 流的完整 OHLC 驱动最后一根（同桶 changeLast，新桶 addNewData）
    const applyV2KlineToChart = (kline: any) => {
        if (!isFocused || loading || !kline) return

        const list = kLineRef.current?.getData()
        if (!list || list.length < 1) return

        const close = Number(kline.close)
        if (!Number.isFinite(close)) return

        const idSec = Math.floor(Number(kline.time) / 1000)
        if (!Number.isFinite(idSec)) return

        const item = {
            vol: Number(kline.volume) || 0,
            open: Number(kline.open),
            high: Number(kline.high),
            low: Number(kline.low),
            close,
            id: idSec,
            time: idSec,
        }

        const last = list[list.length - 1]
        const lastId = Number(last?.id)
        if (!Number.isFinite(lastId)) return

        if (item.id === lastId) {
            kLineRef.current?.changeLast(item)
            return
        }

        if (item.id > lastId) {
            kLineRef.current?.addNewData(item)
        }
        // item.id < lastId：乱序，丢弃
    }

    // const onLoadingHistory = async () => {
    //     if (isLoadingHistory.current) return
    //     isLoadingHistory.current = true
    //     // const res = await fetch_kline_list(period, lastId.current)
    //     const res = await getKLineData({
    //         symbol: symbol,
    //         kType: period,
    //         sType: 1,
    //         pageIndex: 1,
    //         pageSize: 60,
    //     })
    //     isLoadingHistory.current = false
    //     console.log('[ k线加载更多数据 ] >', res)
    //     if (!res || !res.data || !res.data.length) {
    //         return
    //     }
    //     const newData = klineDataFormatter(res)
    //     kLineRef.current?.addHistoryData(newData)
    // }

    const onSlidLeft: KLineChartProps['onSlidLeft'] = () => {
        // onLoadingHistory()
        console.log('onSlidLeft')
    }

    const onSlidRight: KLineChartProps['onSlidRight'] = () => {
        console.log('onSlidRight')
    }

    const labels = [
        t('commonall_text_title_time'),
        t('kline_label_open'),
        t('kline_label_high'),
        t('kline_label_low'),
        t('kline_label_close'),
        t('kline_label_Change'),
        t('kline_label_change_rate'),
        t('kline_label_volume'),
    ]
    useEffect(() => {
        if (!isFocused) {
            requestSeqRef.current += 1
            return
        }

        if (period !== 'time') {
            setKLineState(KLineState.K_LINE)
        } else {
            setKLineState(KLineState.TIME_LINE)
        }
        setGoodsRWA({})
        initKLineList()

        // const interval = setInterval(simulationUpdate, 25000)
        // return () => {
        //     clearInterval(interval)
        // }
        return () => {
            requestSeqRef.current += 1
        }
    }, [period, symbol, type, isFocused, useNewKlineApi, contractWsV2])
    // 合约 v2：订阅 @kline_{interval} 流实时驱动图表
    useEffect(() => {
        if (!contractWsV2 || !isFocused || !symbol) return

        const interval = period === 'time' ? '1m' : period
        const unsubscribe = contractV2SocketGateway.subscribeKline(
            symbol,
            interval,
            (kline: any) => {
                applyV2KlineToChart(kline)
            },
        )

        return () => unsubscribe?.()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [contractWsV2, isFocused, symbol, period, loading])

    useEffect(() => {
        // 新接口 / 合约 v2 模式下不监听老 socket 的 kline 推送
        if (!isFocused || useNewKlineApi || contractWsV2) return

        const handler = (e: any) => {
            if (!isKlineMessageForSymbol(e, symbol)) return

            console.log('[ e ] >', e)
            setGoodsRWA((prev: any) => {
                const hasChanged =
                    prev?.close !== e?.close ||
                    prev?.high !== e?.high ||
                    prev?.low !== e?.low ||
                    prev?.volume !== e?.volume ||
                    prev?.timestamp !== e?.timestamp

                return hasChanged ? e : prev
            })
        }
        emitter.on('kline', handler)
        return () => emitter.off('kline', handler)
    }, [symbol, period, isFocused, useNewKlineApi, contractWsV2])

    // 新接口模式：订阅 spot WS ticker，用最新价实时驱动最后一根K线
    const spotTicker: any = useSpotTicker(useNewKlineApi ? symbol : '')
    // 新接口模式：买卖一价走 spot 订单簿（老 socket 的 kline 推送不再使用）
    const spotOrderBook = useSpotOrderBook(useNewKlineApi && !isContract ? symbol : '')
    const displayAsk = useNewKlineApi
        ? spotOrderBook.asks[spotOrderBook.asks.length - 1]?.[0]
        : goodsRWA?.ask
    const displayBid = useNewKlineApi ? spotOrderBook.bids[0]?.[0] : goodsRWA?.bid

    useEffect(() => {
        if (!useNewKlineApi || !isFocused) return
        applyRealtimePriceToChart(spotTicker?.latestPrice)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [useNewKlineApi, isFocused, spotTicker?.latestPrice, period, loading])

    useEffect(() => {
        if (!isFocused) return
        goodsWebSocket()
    }, [goodsRWA?.close, goodsRWA?.volume, goodsRWA?.timestamp, period, loading, isFocused])
    if (!isFocused) {
        return <View style={[fixedDarkTheme as any, styles.page]} />
    }

    return (
        <View style={[fixedDarkTheme as any, styles.page]}>
            <KLinePeriod period={period} loading={loading} />
            {!isContract && (
                <View
                    style={{
                        display: 'flex',
                        flexDirection: 'row',
                        marginHorizontal: proportionalScale(20),
                    }}
                >
                    <View
                        style={{
                            display: 'flex',
                            flexDirection: 'row',
                            alignItems: 'baseline',
                            justifyContent: 'center',
                            gap: 6,
                        }}
                    >
                        <AppText
                            style={{ fontSize: 12, color: fixedDarkColors.downText }}
                            useFontForAllLanguages
                        >
                            {formatNumberWithCommasFixed2(displayAsk, '--')}
                        </AppText>
                        <AppText
                            style={{
                                fontSize: 12,
                                color: fixedDarkColors.downText,
                            }}
                        >
                            {t('swaptrade_home_txs_buy')}
                        </AppText>
                    </View>
                    <View
                        style={{
                            paddingHorizontal: 8,
                            display: 'flex',
                            flexDirection: 'row',
                            alignItems: 'baseline',
                            gap: 6,
                        }}
                    >
                        <AppText
                            style={{ fontSize: 12, color: fixedDarkColors.upText }}
                            useFontForAllLanguages
                        >
                            {formatNumberWithCommasFixed2(displayBid, '--')}
                        </AppText>
                        <AppText
                            style={{
                                fontSize: 12,
                                color: fixedDarkColors.upText,
                            }}
                        >
                            {t('swaptrade_home_txs_sell')}
                        </AppText>
                    </View>
                </View>
            )}
            <View style={styles.kline}>
                <KLineChart
                    key={chartKey}
                    ref={kLineRef}
                    loading={loading}
                    style={styles.kline}
                    kLineState={kLineState}
                    indexdDrawType={IndexdDrawType.MACD}
                    volChartStatues={VolChartType.BAR_CHART}
                    onSlidLeft={onSlidLeft}
                    onSlidRight={onSlidRight}
                    mainValueFormatter={getPriceFormatter()}
                    volFormatter={VOL_FORMATTER}
                    dateTimeFormatter={dateTimeFormatter[period]}
                    selectedInfoLabels={labels.map((str) => `${t(str)}   `)}
                    candleWidth={Platform.OS === 'ios' ? IOS_CANDLE_WIDTH : undefined}
                    backgroundFillBottomColor={fixedDarkColors.background}
                    backgroundFillTopColor={fixedDarkColors.background}
                    gridLineColor={fixedDarkColors.gridLine}
                    priceLabelRightTextColor={fixedDarkColors.text}
                    priceLabelRightBackgroundColor={fixedDarkColors.background}
                    increaseColor={fixedDarkColors.upText}
                    decreaseColor={fixedDarkColors.downText}
                    gridColumns={4}
                    ma1Color={KLINE_MA1_COLOR}
                    ma2Color={KLINE_MA2_COLOR}
                    ma3Color={KLINE_MA3_COLOR}
                    difColor={KLINE_MA1_COLOR}
                    deaColor={KLINE_MA2_COLOR}
                    macdColor={KLINE_MA3_COLOR}
                    volMa1Color={KLINE_MA3_COLOR}
                    volMa2Color={KLINE_MA2_COLOR}
                    legendMarginLeft={legendMarginLeft}
                    // mainLegendMarginTop={KLINE_MAIN_LEGEND_MARGIN_TOP}
                />
                {loading ? (
                    <View style={[styles.loading, { backgroundColor: fixedDarkColors.background }]}>
                        <ActivityIndicator color={fixedDarkColors.upText} size={40} />
                    </View>
                ) : null}
                <>
                    <View
                        pointerEvents="none"
                        style={[
                            styles.sideBorderMask,
                            styles.leftBorderMask,
                            { backgroundColor: fixedDarkColors.background },
                        ]}
                    />
                    <View
                        pointerEvents="none"
                        style={[
                            styles.sideBorderMask,
                            styles.rightBorderMask,
                            { backgroundColor: fixedDarkColors.background },
                        ]}
                    />
                </>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    page: {
        flex: 1,
        justifyContent: 'flex-start',
        // paddingTop: proportionalVerticalScale(8),
        backgroundColor: '#000000',
    },
    kline: {
        flex: 1,
        width: '100%',
    },
    loading: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
    },
    sideBorderMask: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: 1,
    },
    leftBorderMask: {
        left: 0,
    },
    rightBorderMask: {
        right: 0,
    },
})
