import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import {
    ActivityIndicator,
    Dimensions,
    Image,
    StyleSheet,
    View,
    Platform,
    PixelRatio,
} from 'react-native'
import { KLineChart, KLineState, IndexdDrawType, VolChartType, MaxMinCalcModel } from 'rn-kline'
import type { KLineChartRef, KLineChartProps } from 'rn-kline'
import { type IPeriod } from './config'
import { getKLineData, getKlineHistory } from '@/api/us-trade'
import { getFuturesKlineHistory } from '@/api/contract'
import contractV2SocketGateway from '@/features/trade/shared/services/contractV2SocketGateway'
import { useSpotKline } from '@/views/spot-details/hooks/useSpotKline'
import { useSpotBookTicker } from '@/views/spot-details/hooks/useSpotBookTicker'
import AlignAndroidText from '@/components/AlignAndroidText'
import AppText from '@/components/AppText'
import { KLinePeriod } from './components/KLinePeriod'
import { KLineLocale } from './components/KLineLocale'
import { dateTimeFormatter } from './config'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import { useSelector, useDispatch } from 'react-redux'
import { emitter } from '@/utils/bus'
import { getKlineChartColors } from '@/theme/detailTheme'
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

// 老 socket 的频道名形如 kline_his_sp:OPUSDT:15m。切周期后旧周期的包还会再来几条，
// 而 isKlineMessageForSymbol 只比 symbol、不看周期，于是 5m 的推送会被应用到 15m 的图上。
// 能认出周期后缀的就必须和当前周期对上；认不出的（其它频道形态）保持原样放行，避免误杀。
const getMessageInterval = (message: any) => {
    const matched = String(message?.symbol || '').match(/:(\d+(?:mo|m|h|d|w|y))$/i)
    return matched ? matched[1].toLowerCase() : ''
}

const IOS_CANDLE_WIDTH = 6
/** 主图 MA / MACD 副图图例配色（与页面统一，避免 Android 使用 rn-kline 内置默认色） */
const KLINE_MA1_COLOR = '#FF59C5'
const KLINE_MA2_COLOR = '#AB6EF5'
const KLINE_MA3_COLOR = '#FAAD14'
const WEEK_START_UTC_MONDAY_SEC = 4 * 86400
/**
 * Y 轴范围必须把「最新一根」K 线算进去。
 * rn-kline Android 默认 CALC_NORMAL_WITH_LAST：坐标轴以最新价为种子，且循环里用
 * `i != itemsCount - 1` 跳过最后一根，于是当根最高价撑不开 Y 轴、蜡烛顶部被裁掉
 * （Y 轴顶只停在「最新价 × 1.05」），而最大值标签用 mainHighMaxValue（含最后一根），
 * 于是出现「标签 30.00000，轴顶却只有 12.03292」。
 * CALC_NORMAL_WITH_SHOW 用全部可见 K 线的 high/low 计算坐标轴，最新一根同样计入。
 */
const KLINE_MAX_MIN_CALC_MODEL = MaxMinCalcModel.CALC_NORMAL_WITH_SHOW
/** MA/BOLL 图例距主图区域上边缘（rn-kline: mainLegendMarginTop） */
const KLINE_MAIN_LEGEND_MARGIN_TOP = proportionalVerticalScale(8)
/** 历史 K 线接口失败后的重试次数（不含首次）与间隔 */
const KLINE_HISTORY_RETRY_TIMES = 1
const KLINE_HISTORY_RETRY_DELAY = 800
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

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
    const { period, priceColorConfig, theme } = useSelector((state) => state.user)
    // 图表跟随全局主题；深色分支取值 = rn-kline 原生默认色，所以深色下是零改动
    const chartColors = useMemo(
        () => getKlineChartColors(theme, priceColorConfig),
        [theme, priceColorConfig],
    )
    /** MA/BOLL 图例距图表左边缘（rn-kline: legendMarginLeft，逻辑 dp/pt） */
    const legendMarginLeft = useMemo(() => proportionalScale(20), [])

    const [kLineState, setKLineState] = useState(KLineState.K_LINE)
    const [goodsRWA, setGoodsRWA] = useState<any>({})
    const kLineRef = useRef<KLineChartRef>(null)
    const lastId = useRef<number>(null)
    const isLoadingHistory = useRef(false)
    const updateId = useRef(0)
    const requestSeqRef = useRef(0)
    // 供 WS 回调读取最新 loading，避免订阅 effect 因 loading 抖动而反复退订/重订
    const loadingRef = useRef(true)
    loadingRef.current = loading
    // 原生图表里当前那份数据属于哪个周期；null = 图上没有可用于当前周期的数据。
    // 原生 view 不随周期重建（见下面 chartKey 的注释），所以「图上是谁的数据」只能在 JS 侧记账：
    // 不记的话，历史接口一失败，上一次成功请求的那个周期的 K 线会一直留在图上，
    // 而且 WS 推来的新周期数据还会被并进这份旧数据里。
    const chartDataPeriodRef = useRef<string | null>(null)

    // 注意：key 里不要带 period。带上 period 后切换周期会卸载原生图表、重新挂载一个「空数据」的新图表，
    // 而 initKLineList 里的 setLoading(true) 在 useEffect 中执行（晚于这一帧绘制），
    // 于是空图表会被真实绘制出来一帧以上：此时 calcValues() 的累加循环一次都没进，
    // CALC_*_WITH_SHOW 的种子 Float.MAX_VALUE / Float.MIN_VALUE 原样进了坐标轴，
    // 渲染成 1e36~1e38 量级的 Y 轴数字和成交量的 Infinity。
    // 另外 resetData 走的是全局 TurboModule（非按 view 绑定），重挂载还会和新原生 view 的注册产生竞态。
    // 周期切换只需要换数据：resetData(list, resetShowPosition=true, ...) 已经会把视图位置重置到最右，
    // dateTimeFormatter / overScrollRange 都是 @ReactProp，更新时会重新下发，无需重建原生 view。
    const chartKey = `${normalizeSymbol(symbol)}-${String(type)}`

    // 【需求确认 2026-07-24】K 线必须「按接口提供的展示」：后端返回的全 0 占位 K 线
    // （新币上市前，如 MSXUSDT 2024 年，o=h=l=c=v=0，1mo 一直补到 1976）也要原样进图表，
    // 长按 2024-01 应显示接口的真实值（open 0 / close 0 / vol 0，时间 2024-01），不能丢弃。
    // 之前的 dropEmptyBars 把它们全部过滤掉，导致：上市前区域整段消失、真实 K 线只剩几根
    // 触发原生稀疏渲染问题（要靠 padSparsePeriodBars 补假数据）——这才是「选中 2024 显示
    // 13.33/0.10452 假值」的根因。喂满 600 根接口 K 线后图表天然铺满，占位逻辑几乎不再触发。
    // 全 0 造成的 Y 轴问题已在原生修掉：iOS 负价格刻度有 clamp（MainChartRenderer.m），
    // Android 本来就有 padding 兜底；轴下界为 0、MA 含 0 属于「接口数据的真实呈现」，是预期行为。
    // 这里只挡「字段缺失/NaN」的脏数据，0 值一律放行。
    //
    // 【Android 涨跌幅 NaN%】原生弹框用 (close-open)/open*100，open===0 时 0/0→NaN%。
    // 不改原生：历史数据进图前保证 open≠0。全 0 用 1e-12（%.5f 仍显示 0.00000，涨跌幅 0%）；
    // 仅 open 为 0 时 open=close。只做历史出口，不铺全链路。
    const SAFE_ZERO_PRICE = 1e-12
    const sanitizeOpenForChangeRate = (open: number, close: number) => {
        if (open !== 0) return { open, close }
        if (close === 0) return { open: SAFE_ZERO_PRICE, close: SAFE_ZERO_PRICE }
        return { open: close, close }
    }
    const dropInvalidBars = (bars: any[]) =>
        bars
            .filter(
                (b) =>
                    Number.isFinite(b.open) &&
                    Number.isFinite(b.high) &&
                    Number.isFinite(b.low) &&
                    Number.isFinite(b.close),
            )
            .map((b) => {
                const { open, close } = sanitizeOpenForChangeRate(b.open, b.close)
                if (open === b.open && close === b.close) return b
                return {
                    ...b,
                    open,
                    close,
                    high: Math.max(b.high, open, close),
                    low: Math.min(b.low === 0 ? open : b.low, open, close),
                }
            })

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
            const id = toChartId(it.t / 1000, period)

            newData[j] = {
                vol: v,
                open: o,
                high: h,
                close: c,
                low: l,
                id,
                time: id,
            }
        }
        return dropInvalidBars(newData)
    }

    // 新接口（/api/v1/kline）已按时间升序返回，字段同为 {t,o,h,l,c,v}，直接顺序映射，无需反转
    const klineDataFormatterAsc = (res: any) => {
        const arr = res.data
        const len = arr.length
        const newData = new Array(len)

        for (let i = 0; i < len; i++) {
            const it = arr[i]
            const id = toChartId(it.t / 1000, period)

            newData[i] = {
                vol: +it.v,
                open: +it.o,
                high: +it.h,
                close: +it.c,
                low: +it.l,
                id,
                time: id,
            }
        }
        return dropInvalidBars(newData)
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

    // 长周期（1d/1w/1mo/1y）真实根数太少时，往左补占位，让原生图表有足够根数正常绘制。
    // 【为什么必须补】rn-kline 原生（iOS/Android）在 K 线根数远小于一屏时整图无法渲染，
    //   resetData 后画面一片空白（实测 MSXUSDT 1w 仅 5 根、1mo 仅 2 根真实 K 线时整图不显示）。
    //   注：commit 4a1b4af9 修的是「十字线选中位错位」，不是「稀疏根数不渲染」，两者不同，补位仍必要。
    // 【占位价用首根真实 K 线的开盘价，而不是最新价】新币上市前（2024、2008…）本无成交；
    //   旧实现用最新价铺平，导致上市前时间轴变成一条「今日价」假线、选中还显示今日价，与事实矛盾。
    //   改用首根开盘价 => 上市前是一条停在「发行价」的平线，视觉与语义都更接近「那时还没开始」。
    // 【时间戳按周期日历回退】按本地日历逐 月/周/日/年 回退（而非固定 30 天步长），
    //   占位落在整月/整周/整日起点，坐标轴标签干净，不会出现 01/13 这种漂移。
    // 【padAnyPeriod】历史接口失败、只能拿 WS 起图时，任何周期都只有一根真实 K 线，
    //   同样会踩到「根数远小于一屏 => 原生整图不渲染」，所以这条兜底路径要求对所有周期补位。
    const padSparsePeriodBars = (bars: any[], p: string, padAnyPeriod = false) => {
        if (!bars?.length) return bars
        if (!padAnyPeriod && p !== '1d' && p !== '1w' && p !== '1mo' && p !== '1y') return bars
        // rn-kline 原生每根 K 线默认宽 25px（itemWidth 默认值），换算成 dp 估算铺满屏宽所需根数
        const slot = 25 / PixelRatio.get()
        const minCount = Math.ceil(Dimensions.get('window').width / slot) + 4
        if (bars.length >= minCount) return bars

        const first = bars[0]
        const price = Number(first.open) || Number(first.close) || 0
        const padCount = minCount - bars.length
        // 从首根真实 K 线的「显示用 id」出发，按本地日历回退 n 个周期，得占位 id（同为显示用空间）
        const stepBackId = (n: number) => {
            const d = new Date(first.id * 1000)
            if (p === '1mo')
                return (
                    new Date(
                        d.getFullYear(),
                        d.getMonth() - n,
                        d.getDate(),
                        d.getHours(),
                        d.getMinutes(),
                        d.getSeconds(),
                    ).getTime() / 1000
                )
            if (p === '1y')
                return (
                    new Date(
                        d.getFullYear() - n,
                        d.getMonth(),
                        d.getDate(),
                        d.getHours(),
                        d.getMinutes(),
                        d.getSeconds(),
                    ).getTime() / 1000
                )
            if (p === '1w') return first.id - n * 7 * 86400
            return first.id - n * periodToSec(p) // 1d（= 86400）及 padAnyPeriod 下的各短周期
        }
        const padding = new Array(padCount)
        for (let i = 0; i < padCount; i++) {
            const id = stepBackId(padCount - i)
            padding[i] = {
                id,
                time: id,
                open: price,
                close: price,
                high: price,
                low: price,
                vol: 0,
                // 占位标记：原生（iOS/Android）据此跳过绘制与十字线选中，
                // 使上市前区域「无数据、不可选中」，同时仍占位以让稀疏数据能正常渲染。
                isPad: true,
            }
        }
        return padding.concat(bars)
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

    // ────────────────────────────────────────────────────────────────────────
    // 日/周/月/年 K 线的「显示用时间戳」换算
    //
    // 后端给的 t 是 UTC 桶起点（如月线 2026-07 桶 = 2026-07-01T00:00:00Z），
    // 而两端原生都用「设备本地时区」格式化：Android SimpleDateFormat、iOS NSDateFormatter
    // 都没有 setTimeZone，只能吃一个 pattern 字符串。
    // 于是同一根 K 线：东九区显示 2026-07-01 09:00、西半球显示 2026-06-30 17:00，
    // 月线 pattern 'yyyy-MM' 就渲染成了 2026-06 —— 七月的 K 线被标成六月，两端也对不上。
    //
    // 长周期桶的身份是「UTC 的那一天/那一周/那个月」，不该随设备时区漂移，
    // 所以喂给图表前把时间戳平移成「本地时钟读数 == 原 UTC 时钟读数」的那个瞬间，
    // 本地时区格式化出来就正好是 UTC 桶标签，且两端一致。
    // 用「取 UTC 各字段 → 按本地字段重建 Date」而不是加减固定 offset，
    // 这样夏令时切换那两天也不会差一小时。
    //
    // 分时/分钟/小时线不动（identity）：那时候用户要看的就是本地时间，
    // 而且高频路径不引入任何额外换算。
    const UTC_LABEL_PERIODS = ['1d', '1w', '1mo', '1y']

    // 真实 epoch 秒 → 图表内部使用的显示用 id
    const toChartId = (sec: number, p: string) => {
        if (!UTC_LABEL_PERIODS.includes(p) || !Number.isFinite(sec)) return sec
        const d = new Date(sec * 1000)
        return (
            new Date(
                d.getUTCFullYear(),
                d.getUTCMonth(),
                d.getUTCDate(),
                d.getUTCHours(),
                d.getUTCMinutes(),
                d.getUTCSeconds(),
            ).getTime() / 1000
        )
    }

    // 显示用 id → 真实 epoch 秒（toChartId 的逆运算，用于和 toBucketId 等真实时间比较）
    const fromChartId = (sec: number, p: string) => {
        if (!UTC_LABEL_PERIODS.includes(p) || !Number.isFinite(sec)) return sec
        const d = new Date(sec * 1000)
        return (
            Date.UTC(
                d.getFullYear(),
                d.getMonth(),
                d.getDate(),
                d.getHours(),
                d.getMinutes(),
                d.getSeconds(),
            ) / 1000
        )
    }

    // contractWsV2 走合约 v2 历史接口；useNewKlineApi 走数字货币现货新接口；否则老接口
    const requestKlineHistory = (interval: string) => {
        if (contractWsV2) {
            return getFuturesKlineHistory({ symbol: symbol, interval, limit: 600 })
        }
        if (useNewKlineApi) {
            return getKlineHistory({ symbol: symbol, interval, limit: 600 })
        }
        return getKLineData({
            symbol: symbol,
            kType: interval,
            sType: type,
            pageIndex: 1,
            pageSize: 600,
        })
    }

    // 拿不到当前周期的历史数据时必须清图。
    // ⚠️ 不清的话原生图表里还留着上一次 resetData 成功的那份数据（可能是别的周期的），
    //    loading 一收就直接露出来 —— 这正是「上次成功的是 5m，之后切到任何周期都显示 5m」。
    const clearChart = () => {
        chartDataPeriodRef.current = null
        kLineRef.current?.resetData([], true, Platform.OS !== 'android')
    }

    const initKLineList = async () => {
        const requestSeq = ++requestSeqRef.current

        if (!symbol) {
            loadingRef.current = true
            setLoading(true)
            return
        }
        loadingRef.current = true
        setLoading(true)
        // 周期/币种一变，图上那份数据就不再属于当前周期了。先把标记作废：
        // 这样即使接下来请求失败，WS 回调也不会把新周期的推送并进旧周期的 K 线里。
        chartDataPeriodRef.current = null

        const interval = period == 'time' ? '1m' : period
        let res: any = null
        let requestError: any = null

        // 历史接口是整页的唯一数据源，失败一次就整页不可用，做一次有界重试。
        // 重试期间 loading 一直挂着（遮罩不撤），不会露出上一个周期的图。
        for (let attempt = 0; attempt <= KLINE_HISTORY_RETRY_TIMES; attempt++) {
            try {
                res = await requestKlineHistory(interval)
                requestError = null
                break
            } catch (err: any) {
                if (requestSeq !== requestSeqRef.current) return
                requestError = err || new Error('kline history request failed')
                // 401 已在响应拦截器里走登出流程，重试没有意义
                if (err?.isUnauthorized || err?.code === 401) break
                if (attempt < KLINE_HISTORY_RETRY_TIMES) {
                    await delay(KLINE_HISTORY_RETRY_DELAY)
                    if (requestSeq !== requestSeqRef.current) return
                }
            }
        }

        try {
            if (requestSeq !== requestSeqRef.current) return
            if (requestError) {
                console.error('[ K线数据加载失败 ] >', requestError)
                clearChart()
                return
            }
            if (!res || !res.data || !res.data.length) {
                clearChart()
                return
            }
            // v2 与现货新接口都返回升序 {t,o,h,l,c,v}，直接顺序映射
            const newData =
                contractWsV2 || useNewKlineApi
                    ? klineDataFormatterAsc(res)
                    : klineDataFormatter(res)
            // 挡掉 NaN 脏数据后可能一根不剩，按空数据处理，不要把空数组之外的东西喂给图表
            if (!newData.length) {
                clearChart()
                return
            }
            kLineRef.current?.resetData(
                padSparsePeriodBars(newData, period),
                true,
                Platform.OS !== 'android',
            )
            // 记账：图上这份数据属于当前周期，WS 推送可以往里并了
            chartDataPeriodRef.current = period
        } catch (err) {
            console.error('[ K线数据处理失败 ] >', err)
            clearChart()
        } finally {
            if (requestSeq === requestSeqRef.current) {
                loadingRef.current = false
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

    // 历史数据拿不到时（接口失败 / 接口没数据）的兜底：按「切换后订阅的那个周期」的 WS 推送起图，
    // 而不是继续显示上一次请求成功的那个周期的历史数据。
    // 只有一根真实 K 线时原生整图不渲染，所以照旧补 isPad 占位（原生不绘制、不可十字线选中）。
    const seedChartFromWs = (bar: any, p: string) => {
        if (!bar || !Number.isFinite(Number(bar.close)) || !Number.isFinite(Number(bar.id))) return
        kLineRef.current?.resetData(
            padSparsePeriodBars([bar], p, true),
            true,
            Platform.OS !== 'android',
        )
        chartDataPeriodRef.current = period
    }

    // 图上那份数据确实属于当前周期时才返回它；否则返回 null（历史失败后图是空的或还是旧周期的）
    const getCurrentPeriodBars = () =>
        chartDataPeriodRef.current === period ? kLineRef.current?.getData() : null

    const goodsWebSocket = () => {
        if (!isFocused) return
        // loading 读 ref 而不是 state：切周期那一帧里 state 还是上一次的 false
        // （setLoading 在 effect 里执行，晚于本次 render），会抢在历史数据到达前先起一根图。
        if (Object.keys(goodsRWA)?.length < 1 || !goodsRWA.close || loadingRef.current) return

        const p = period === 'time' ? '1m' : period
        const tsSec = Math.floor(Number(goodsRWA.timestamp) / 1000)
        // bucketId 始终是「真实时间」；图表里的 id 是显示用 id，两者比较前统一用 fromChartId 还原
        const bucketId = toBucketId(tsSec, p)
        const price = Number(goodsRWA.close)
        if (!Number.isFinite(price)) return

        // ⚠️ 老 socket 推送的 open/high/low/volume 不是「当前周期桶」的统计值（推送未按 interval 区分），
        // 整根覆盖会把该桶已累积的真实最高/最低抹掉：周期越长越明显，
        // 1d/1w/1mo 当根的最高价会被压成推送值，导致主图「最大值」标签显示偏小。
        // 桶内语义：open 固定不变、high 单调不减、low 单调不增、vol 单调不减，按此合并而非覆盖。
        const mergeIntoBar = (bar: any) => {
            const barId = Number(bar?.id)
            const barOpen = Number(bar?.open)
            const barHigh = Number(bar?.high)
            const barLow = Number(bar?.low)

            return {
                vol: Math.max(Number(bar?.vol) || 0, Number(goodsRWA.volume) || 0),
                open: Number.isFinite(barOpen) ? barOpen : price,
                high: Math.max(Number.isFinite(barHigh) ? barHigh : price, price),
                low: Math.min(Number.isFinite(barLow) ? barLow : price, price),
                close: price,
                id: barId,
                time: barId,
            }
        }

        // 新桶：开=高=低=收=最新价
        // 入参是真实时间，写进图表前换成显示用 id
        const seedNewBar = (realId: number) => {
            const id = toChartId(realId, p)

            return {
                vol: Number(goodsRWA.volume) || 0,
                open: price,
                high: price,
                low: price,
                close: price,
                id,
                time: id,
            }
        }

        // 起图兜底用推送里真实的 OHLC，而不是 seedNewBar 的「开=高=低=收」。
        // seedNewBar 是给「新桶刚开」用的；用它还原一个已经走了一半的桶，会把该桶真实的
        // 最高/最低压成收盘价，而且 mergeIntoBar 只会用 max/min 往外扩，丢掉的低点再也回不来。
        // 实测老 socket 的推送是按周期分的（频道名形如 kline_his_sp:OPUSDT:15m，
        // high/low 是桶内值，24 小时的高低在 high24/low24 另给），所以这里可以直接用。
        // 仍和最新价取 max/min 兜底，保证不会比原来的扁平写法更差。
        const seedBarFromPush = (realId: number) => {
            const id = toChartId(realId, p)
            const pushedOpen = Number(goodsRWA.open)
            const pushedHigh = Number(goodsRWA.high)
            const pushedLow = Number(goodsRWA.low)

            return {
                vol: Number(goodsRWA.volume) || 0,
                open: Number.isFinite(pushedOpen) ? pushedOpen : price,
                high: Math.max(Number.isFinite(pushedHigh) ? pushedHigh : price, price),
                low: Math.min(Number.isFinite(pushedLow) ? pushedLow : price, price),
                close: price,
                id,
                time: id,
            }
        }

        const list = getCurrentPeriodBars()
        if (!list || list.length < 1) {
            seedChartFromWs(seedBarFromPush(bucketId), p)
            return
        }

        const currentIndex = list.findIndex((item) => {
            const itemId = fromChartId(Number(item?.id), p)

            return Number.isFinite(itemId) && toBucketId(itemId, p) === bucketId
        })

        if (currentIndex >= 0) {
            const merged = mergeIntoBar(list[currentIndex])

            if (currentIndex === list.length - 1) {
                kLineRef.current?.changeLast(merged)
                return
            }

            kLineRef.current?.changeItem(currentIndex, merged)
            return
        }

        const last = list[list.length - 1]
        const lastId = fromChartId(Number(last?.id), p)

        if (bucketId === lastId) {
            kLineRef.current?.changeLast(mergeIntoBar(last))
            return
        }

        // ✅ 新桶：严格只允许 +1 桶（防止乱序/跳桶）
        const step = periodToSec(p)
        const expectedNext = lastId + step

        if (bucketId === expectedNext) {
            kLineRef.current?.addNewData(seedNewBar(bucketId))
            return
        }

        if (
            (period === '1d' || period === '1w' || period === '1mo' || period === '1y') &&
            bucketId > lastId
        ) {
            kLineRef.current?.addNewData(seedNewBar(bucketId))
            return
        }

        // ✅ 如果直接跳了多个桶：补洞（可选但强烈建议）
        if (bucketId > expectedNext) {
            // 方案A：直接拉一次缺失区间（推荐）
            // 方案B：先用 last close 造“空K”补齐，再 addNewData 真K
            // 先简单处理：不直接 add，避免乱序；你可以在这里触发补数据
            return
        }

        // bucketId < last.id：乱序包，直接丢弃
    }

    // 现货 / 合约 v2：用 @kline_{interval} 流的完整 OHLC 驱动最后一根（同桶 changeLast，新桶 addNewData）
    const applyV2KlineToChart = (kline: any) => {
        if (!isFocused || loadingRef.current || !kline) return

        const close = Number(kline.close)
        if (!Number.isFinite(close)) return

        const idSec = Math.floor(Number(kline.time) / 1000)
        if (!Number.isFinite(idSec)) return

        // 这里 id 直接用显示用 id：下面只和图表里已有的 id 比大小，两边同处显示空间
        const chartId = toChartId(idSec, period)
        const item = {
            vol: Number(kline.volume) || 0,
            open: Number(kline.open),
            high: Number(kline.high),
            low: Number(kline.low),
            close,
            id: chartId,
            time: chartId,
        }

        const list = getCurrentPeriodBars()
        if (!list || list.length < 1) {
            seedChartFromWs(item, period)
            return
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
    }

    const onSlidRight: KLineChartProps['onSlidRight'] = () => {}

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
        // loading 不进依赖：加载态由 loadingRef 在回调内判断，避免历史拉取导致同周期反复退订/重订
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [contractWsV2, isFocused, symbol, period])

    // 现货新接口：订阅 spot WS @kline_{interval} 实时驱动图表
    const spotKlineInterval =
        useNewKlineApi && !contractWsV2 ? (period === 'time' ? '1m' : period) : ''
    const spotKline: any = useSpotKline(
        useNewKlineApi && !contractWsV2 ? symbol : '',
        spotKlineInterval,
    )
    // 现货新接口：买卖一走 @book_ticker
    const spotBookTicker: any = useSpotBookTicker(
        useNewKlineApi && !isContract && !contractWsV2 ? symbol : '',
    )
    const displayAsk = useNewKlineApi ? spotBookTicker?.ask : goodsRWA?.ask
    const displayBid = useNewKlineApi ? spotBookTicker?.bid : goodsRWA?.bid

    useEffect(() => {
        if (!useNewKlineApi || contractWsV2 || !isFocused) return
        applyV2KlineToChart(spotKline)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [useNewKlineApi, contractWsV2, isFocused, spotKline, period, loading])

    useEffect(() => {
        // 新接口 / 合约 v2 模式下不监听老 socket 的 kline 推送
        if (!isFocused || useNewKlineApi || contractWsV2) return

        const handler = (e: any) => {
            if (!isKlineMessageForSymbol(e, symbol)) return
            // 切周期后旧周期的包还会再来几条，不挡掉就会画到新周期的图上
            const messageInterval = getMessageInterval(e)
            if (messageInterval && messageInterval !== (period === 'time' ? '1m' : period)) return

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

    useEffect(() => {
        if (!isFocused) return
        goodsWebSocket()
    }, [goodsRWA?.close, goodsRWA?.volume, goodsRWA?.timestamp, period, loading, isFocused])
    if (!isFocused) {
        return <View style={[styles.page, { backgroundColor: chartColors.background }]} />
    }

    return (
        <View style={[styles.page, { backgroundColor: chartColors.background }]}>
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
                            style={{ fontSize: 12, color: chartColors.downText }}
                            useFontForAllLanguages
                        >
                            {formatNumberWithCommasFixed2(displayAsk, '--')}
                        </AppText>
                        <AppText
                            style={{
                                fontSize: 12,
                                color: chartColors.downText,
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
                            style={{ fontSize: 12, color: chartColors.upText }}
                            useFontForAllLanguages
                        >
                            {formatNumberWithCommasFixed2(displayBid, '--')}
                        </AppText>
                        <AppText
                            style={{
                                fontSize: 12,
                                color: chartColors.upText,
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
                    maxMinCalcModel={KLINE_MAX_MIN_CALC_MODEL}
                    volChartStatues={VolChartType.BAR_CHART}
                    onSlidLeft={onSlidLeft}
                    onSlidRight={onSlidRight}
                    mainValueFormatter={getPriceFormatter()}
                    // 右侧 Y 轴刻度的精度：iOS 和 Android 走的是不同的 formatter，必须分开下发。
                    // iOS 的 MainChartRenderer.drawRightText 用的是 valueFormatter（不是 mainValueFormatter），
                    // 不传就落到 KLinePainterView 的默认值 %.03f，于是坐标轴是 3 位小数（-0.687），
                    // 而最高/最低价标签走 mainValueFormatter = %.5f（0.00000），同一张图两种精度。
                    // Android 的坐标轴本来就走 mainRenderer.getValueFormatter()（= mainValueFormatter），
                    // 精度已经对了；而它的 valueFormatter 被 KlineViewManager 映射到 setIndexValueFormatter，
                    // 也就是副图 MACD 的格式化器 —— 同名不同义，传下去只会把 MACD 的小数位改掉。
                    // 所以这里只在 iOS 下发。
                    valueFormatter={Platform.OS === 'ios' ? getPriceFormatter() : undefined}
                    dateTimeFormatter={dateTimeFormatter[period]}
                    selectedInfoLabels={labels.map((str) => `${t(str)}   `)}
                    candleWidth={Platform.OS === 'ios' ? IOS_CANDLE_WIDTH : undefined}
                    overScrollRange={
                        period === '1w' || period === '1mo'
                            ? Dimensions.get('window').width * 0.38
                            : undefined
                    }
                    backgroundFillBottomColor={chartColors.background}
                    backgroundFillTopColor={chartColors.background}
                    gridLineColor={chartColors.gridLine}
                    priceLabelRightTextColor={chartColors.priceLabelText}
                    priceLabelRightBackgroundColor={chartColors.priceLabelBackground}
                    increaseColor={chartColors.upText}
                    decreaseColor={chartColors.downText}
                    // 以下配色在浅色主题下是必需的：rn-kline 的原生默认值是为深色底设计的
                    // （例如最高/最低价标签默认纯白、十字线默认 #CFD3E9），白底上会直接看不见。
                    // ⚠️ iOS 只接了 31 个 prop（Android 118 个），这一段里除 background/grid/
                    // priceLabelRight/increase/decrease 之外的 prop 在 iOS 上目前是空转的，
                    // iOS 侧的对应颜色仍来自 ChartStyle.h 的编译期 #define。
                    labelTextColor={chartColors.axisText}
                    commonTextColor={chartColors.axisText}
                    volLegendColor={chartColors.axisText}
                    limitTextColor={chartColors.limitText}
                    priceLineColor={chartColors.priceLine}
                    priceLineRightColor={chartColors.priceLineRight}
                    selectedXLineColor={chartColors.crossXLine}
                    selectedYLineColor={chartColors.crossYLine}
                    selectedYColor={chartColors.crossY}
                    selectedCrossBigColor={chartColors.crossBig}
                    selectedXLabelBackgroundColor={chartColors.selectedLabelBackground}
                    selectedLabelTextColor={chartColors.selectedLabelText}
                    selectedPriceBoxBackgroundColor={chartColors.selectedPriceBoxBackground}
                    selectedInfoBox={chartColors.selectedInfoBox}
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
                    <View style={[styles.loading, { backgroundColor: chartColors.background }]}>
                        <ActivityIndicator color={chartColors.upText} size={40} />
                    </View>
                ) : null}
                <View pointerEvents="none" style={styles.watermark}>
                    <Image
                        source={
                            theme === 'dark'
                                ? require('@/assets/images/kline-watermark-dark.png')
                                : require('@/assets/images/kline-watermark-light.png')
                        }
                        style={styles.watermarkImage}
                        resizeMode="contain"
                    />
                </View>
                <>
                    <View
                        pointerEvents="none"
                        style={[
                            styles.sideBorderMask,
                            styles.leftBorderMask,
                            { backgroundColor: chartColors.background },
                        ]}
                    />
                    <View
                        pointerEvents="none"
                        style={[
                            styles.sideBorderMask,
                            styles.rightBorderMask,
                            { backgroundColor: chartColors.background },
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
        // 背景色改由 chartColors.background 内联下发（跟随主题），这里不再写死黑色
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
    watermark: {
        position: 'absolute',
        alignSelf: 'center',
        top: '30%',
        width: proportionalScale(106),
        height: proportionalVerticalScale(39),
        opacity: 0.2,
    },
    watermarkImage: {
        width: '100%',
        height: '100%',
    },
})
