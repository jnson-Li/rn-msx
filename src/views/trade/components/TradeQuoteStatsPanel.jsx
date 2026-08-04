import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useRoute } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import AsyncStorage from '@react-native-async-storage/async-storage'
import SkeletonLoading from 'expo-skeleton-loading'
import Icon from '@/components/Icon'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'
import { ChevronDownIcon } from '@/assets/icon'
import {
    fmtLocaleBigNumber,
    fmtNum,
    fmtPercentRaw,
    pickFirstItem,
    toNumber,
} from '@/views/stonks100-details-v2/components/financeFormatters'
import {
    formatNumber,
    formatNumberWithCommasFixed2,
    truncateDecimals5,
    formatUpdateTime,
} from '@/utils/utils'
import { formatMarketCryptoSpotBaseSymbol } from '@/utils/marketCryptoSpotSymbol'
import { getDetailPageColors } from '@/theme/detailTheme'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { isMiniTickerDashPlaceholder } from '@/features/market/realtime/miniTickerUtils'

const ps = (value) => proportionalScale(value)
const pv = (value) => proportionalVerticalScale(value)
const pf = (value) => proportionalFontScale(value)
const scaleUp = (size) => proportionalScale(size)

// 骨架色跟随主题：深色沿用原值，浅色用浅灰，避免深色骨架落在白底上
const SKELETON_COLORS = {
    dark: { shimmerBg: '#555555', shimmerHighlight: '#666666', bar: '#333333' },
    light: { shimmerBg: '#FFFFFF', shimmerHighlight: '#EAEAEA', bar: '#EAEAEA' },
}

const PRICE_DISPLAY_TYPES = {
    LATEST: 'latest',
    MARK: 'mark',
    // INDEX: 'index',
}

const TRADE_QUOTE_PRICE_TYPE_STORAGE_KEY = 'trade_quote_price_display_type'

const normalizeStoredPriceType = (value) => {
    if (
        value === PRICE_DISPLAY_TYPES.LATEST ||
        value === PRICE_DISPLAY_TYPES.MARK
        // value === PRICE_DISPLAY_TYPES.INDEX
    ) {
        return value
    }
    return PRICE_DISPLAY_TYPES.LATEST
}

const hasValue = (value) => value !== undefined && value !== null && value !== ''

/** 可安全做 Number / 涨跌色 的数值；"--" 不算 */
const hasNumericQuote = (value) =>
    hasValue(value) && !isMiniTickerDashPlaceholder(value) && Number.isFinite(Number(value))

const formatEasternTime = (value) => {
    if (!hasValue(value)) return undefined

    try {
        return new Intl.DateTimeFormat('en-GB', {
            timeZone: 'America/New_York',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
        })
            .format(new Date(Number(value)))
            .replace(/\u200e/g, '')
    } catch (error) {
        return undefined
    }
}

// 用服务器时间戳（update_time）与本地时间校准，返回 offset（ms）
// offset = serverTime - localNow，后续 localNow + offset 即为校准后的"当前服务器时间"
const calcServerOffset = (serverTimestamp) => {
    if (!hasValue(serverTimestamp)) return 0
    return Number(serverTimestamp) - Date.now()
}

const EASTERN_TIME_REFRESH_INTERVAL = 30 * 1000 // 30 秒

const pickFirstValue = (source, keys = []) => {
    for (const key of keys) {
        if (hasValue(source?.[key])) return source[key]
    }
    return undefined
}

const isZhLayout = (language) =>
    String(language || '')
        .toLowerCase()
        .startsWith('zh')

const formatZhLabel = (label) => {
    const text = String(label || '').trim()
    return text.length === 2 ? `${text[0]} ${text[1]}` : text
}

function isEmptyObject(obj) {
    if (obj == null) {
        return true
    }
    if (typeof obj !== 'object') {
        return true
    }
    return Object.keys(obj).length === 0
}

function TradeQuoteStatsPanel({
    activeMode,
    stockDetail,
    contractDetail,
    extInfo,
    market,
    // 不设默认精度：precision 为 null/undefined 时 formatNumberWithCommasFixed2 会按原值展示（不截断），
    // 用于详情数据返回前的首屏；拿到后端精度后再由父组件传入具体位数。
    precision,
    // false：HTTP 详情未就绪，价格/涨跌幅/24h 指标显示骨架（避免 WS 先到导致精度闪动）
    httpQuoteReady = true,
    // true：开盘倒计时展示中，左右报价区强制 --（与 OpeningCountdownPanel 同源）
    maskQuoteForOpening = false,
}) {
    const route = useRoute()
    const { params } = route
    const { t, i18n } = useTranslation()
    const { priceColorConfig, theme } = useSelector((state) => state.user)
    const colors = useMemo(
        () => getDetailPageColors(theme, priceColorConfig),
        [theme, priceColorConfig],
    )
    const styles = useMemo(() => createStyles(colors), [colors])
    const skeleton = SKELETON_COLORS[theme === 'light' ? 'light' : 'dark']
    const [expanded, setExpanded] = useState(false)
    const [selectedPriceType, setSelectedPriceType] = useState(PRICE_DISPLAY_TYPES.LATEST)
    const priceTypeSheetRef = useRef(null)

    const renderQuoteSkeleton = (style) => (
        <SkeletonLoading background={skeleton.shimmerBg} highlight={skeleton.shimmerHighlight}>
            <View style={[style, { backgroundColor: skeleton.bar }]} />
        </SkeletonLoading>
    )

    useEffect(() => {
        let cancelled = false

        AsyncStorage.getItem(TRADE_QUOTE_PRICE_TYPE_STORAGE_KEY)
            .then((stored) => {
                if (cancelled || !stored) return
                setSelectedPriceType(normalizeStoredPriceType(stored))
            })
            .catch(() => {})

        return () => {
            cancelled = true
        }
    }, [])

    const handlePriceTypeSelect = useCallback((priceType) => {
        const nextPriceType = normalizeStoredPriceType(priceType)
        setSelectedPriceType(nextPriceType)
        priceTypeSheetRef.current?.close()
        AsyncStorage.setItem(TRADE_QUOTE_PRICE_TYPE_STORAGE_KEY, nextPriceType).catch(() => {})
    }, [])

    const upColor = priceColorConfig?.upColor
    const downColor = priceColorConfig?.downColor

    // 美东时间本地定时刷新：首次从接口 update_time 校准偏差，之后每 30s 用本地时钟推算
    const serverOffsetRef = useRef(null) // 存储 serverTime - localNow 的偏差（ms）
    const [easternTime, setEasternTime] = useState(null)

    const isZh = isZhLayout(i18n.language)
    const isCryptoContractMode = activeMode === 'cryptoContract'
    const showCompactContractPrice = isCryptoContractMode || activeMode === 'cryptoSpot'
    const detail = stockDetail || {}
    const contract = contractDetail || {}

    const isContractMode = useMemo(() => {
        return (
            (activeMode === 'cryptoContract' || activeMode === 'rwaContract') &&
            activeMode !== 'cryptoSpot' &&
            params?.marketCategoryKey !== 'crypto'
        )
    }, [activeMode, params?.marketCategoryKey])

    // Mock数据
    // const contract = {
    //     after_market_data: {
    //         change_amount: 2.35,
    //         change_percent: 0.543,
    //         high: 435.2,
    //         low: 430.5,
    //         open_price: 432.0,
    //         session: 'post_market',
    //         symbol: 'TSLA',
    //         trade_date: '2026-06-03',
    //         turnover: 150000000,
    //         update_time: 1780512000000,
    //         volume: 350000,
    //     },
    // }
    const isExtInfoValid =
        detail?.ext_info?.is_valid === true || contract?.ext_info?.is_valid === true

    const overview = extInfo?.overview || {}
    const balanceItem = pickFirstItem(extInfo?.balance_sheets) || {}

    const price =
        market?.latestPrice ??
        pickFirstValue(contract, ['price', 'lastPrice', 'closePrice']) ??
        pickFirstValue(detail, ['price', 'latestPrice'])

    const approxPrice =
        pickFirstValue(detail, ['price', 'latestPrice']) ??
        pickFirstValue(contract, ['markPrice', 'indexPrice', 'underlyingPrice']) ??
        price

    const changePercent =
        market?.changePercent ??
        detail?.todaysChangePerc ??
        contract?.upDownsScope ??
        contract?.change_prec ??
        contract?.change

    const markPrice =
        market?.raw?.data?.markPrice ??
        market?.raw?.mark_prices?.[market?.symbol ?? contract?.symbol] ??
        pickFirstValue(contract, ['markPrice'])

    const indexPrice =
        market?.raw?.data?.futures_index_prices ??
        market?.raw?.futures_index_prices ??
        pickFirstValue(contract, ['futuresIndexPrice'])

    const priceTypeOptions = useMemo(
        () => [
            { key: PRICE_DISPLAY_TYPES.LATEST, label: t('trade_quote_latest_price') },
            { key: PRICE_DISPLAY_TYPES.MARK, label: t('trade_quote_mark_price') },
            // { key: PRICE_DISPLAY_TYPES.INDEX, label: t('trade_quote_index_price') },
        ],
        [t],
    )

    const selectedPriceTypeLabel =
        priceTypeOptions.find((option) => option.key === selectedPriceType)?.label ??
        t('trade_quote_latest_price')

    const metrics = useMemo(() => {
        const high =
            pickFirstValue(detail?.ext_info, ['high_price']) ??
            pickFirstValue(contract?.ext_info, ['high_price'])
        const low =
            pickFirstValue(detail?.ext_info, ['low_price']) ??
            pickFirstValue(contract?.ext_info, ['low_price'])
        const open =
            pickFirstValue(detail?.ext_info, ['open_price']) ??
            pickFirstValue(contract?.ext_info, ['open_price'])
        const preclose =
            pickFirstValue(detail?.ext_info, ['prev_close_price']) ??
            pickFirstValue(contract?.ext_info, ['prev_close_price'])
        const volume =
            pickFirstValue(detail?.ext_info, ['volume']) ??
            pickFirstValue(contract?.ext_info, ['volume'])
        const turnover =
            pickFirstValue(detail?.ext_info, ['turnover']) ??
            pickFirstValue(contract?.ext_info, ['turnover']) ??
            (hasValue(volume) && hasValue(price) ? Number(volume) * Number(price) : undefined)

        const turnoverRate =
            pickFirstValue(detail?.ext_info, ['turnover_rate']) ??
            pickFirstValue(contract?.ext_info, ['turnover_rate'])
        // 52周最高价
        const week52High =
            pickFirstValue(detail?.ext_info, ['highest52weeks_price']) ??
            pickFirstValue(contract?.ext_info, ['highest52weeks_price'])
        // 52周最低价
        const week52Low =
            pickFirstValue(detail?.ext_info, ['lowest52weeks_price']) ??
            pickFirstValue(contract?.ext_info, ['lowest52weeks_price'])
        // 历史最高价
        const allTimeHigh =
            pickFirstValue(detail?.ext_info, ['highest_history_price']) ??
            pickFirstValue(contract?.ext_info, ['highest_history_price'])
        // 历史最低价
        const allTimeLow =
            pickFirstValue(detail?.ext_info, ['lowest_history_price']) ??
            pickFirstValue(contract?.ext_info, ['lowest_history_price'])

        // 市盈率（TTM）
        const peTtm =
            pickFirstValue(detail?.ext_info, ['pe_ttm_ratio']) ??
            pickFirstValue(contract?.ext_info, ['pe_ttm_ratio'])
        // 市盈率（静）
        const peStatic =
            pickFirstValue(detail?.ext_info, ['pe_ratio']) ??
            pickFirstValue(contract?.ext_info, ['pe_ratio'])
        // 市净率
        const pbRatio =
            pickFirstValue(detail?.ext_info, ['pb_ratio']) ??
            pickFirstValue(contract?.ext_info, ['pb_ratio'])
        // 委比
        const bidRatio =
            pickFirstValue(detail?.ext_info, ['bid_ask_ratio']) ??
            pickFirstValue(contract?.ext_info, ['bid_ask_ratio'])
        // 量比
        const volumeRatio =
            pickFirstValue(detail?.ext_info, ['volume_ratio']) ??
            pickFirstValue(contract?.ext_info, ['volume_ratio'])
        //平均价
        const avgPrice =
            pickFirstValue(detail?.ext_info, ['avg_price']) ??
            pickFirstValue(contract?.ext_info, ['avg_price'])
        // beta
        const beta = (() => {
            const v =
                pickFirstValue(detail?.ext_info, ['beta']) ??
                pickFirstValue(contract?.ext_info, ['beta'])
            return Number(v) === 0 ? undefined : v
        })()
        // 总市值
        const marketCap =
            pickFirstValue(detail?.ext_info, ['total_market_val']) ??
            pickFirstValue(contract?.ext_info, ['total_market_val'])
        // 总股本
        const totalShares =
            pickFirstValue(detail?.ext_info, ['issued_shares']) ??
            pickFirstValue(contract?.ext_info, ['issued_shares'])
        // 流通值
        const floatMarketCap =
            pickFirstValue(detail?.ext_info, ['circular_market_val']) ??
            pickFirstValue(contract?.ext_info, ['circular_market_val'])
        //流通股本
        const floatShares =
            pickFirstValue(detail?.ext_info, ['outstanding_shares']) ??
            pickFirstValue(contract?.ext_info, ['outstanding_shares'])
        // 振幅
        let amplitude =
            pickFirstValue(detail?.ext_info, ['amplitude']) ??
            pickFirstValue(contract?.ext_info, ['amplitude'])
        const highNum = toNumber(high)
        const lowNum = toNumber(low)
        const precloseNum = toNumber(preclose)

        if (
            !hasValue(amplitude) &&
            precloseNum &&
            highNum != null &&
            lowNum != null &&
            precloseNum !== 0
        ) {
            amplitude = ((highNum - lowNum) / precloseNum) * 100
        }

        const dividendTtm =
            pickFirstValue(detail?.ext_info, ['dividend_ttm']) ??
            pickFirstValue(contract?.ext_info, ['dividend_ttm'])

        const dividendYieldTtm =
            pickFirstValue(detail?.ext_info, ['dividend_ratio_ttm']) ??
            pickFirstValue(contract?.ext_info, ['dividend_ratio_ttm'])

        // 24小时成交额 contract_market_24h_info or market.raw.data
        const highPrice =
            market?.raw?.data?.high24h ??
            market?.high ??
            pickFirstValue(contract?.contract_market_24h_info, ['highPrice'])
        const lowPrice =
            market?.raw?.data?.low24h ??
            market?.low ??
            pickFirstValue(contract?.contract_market_24h_info, ['lowPrice'])
        const turnover_24 =
            market?.raw?.data?.quoteVolume24h ??
            market?.quoteVolume ??
            pickFirstValue(contract?.contract_market_24h_info, ['turnover'])
        const volume_24 =
            market?.raw?.data?.volume24h ??
            market?.volume ??
            pickFirstValue(contract?.contract_market_24h_info, ['volume'])
        return {
            high,
            low,
            open,
            preclose,
            volume,
            turnover,
            turnoverRate,
            week52High,
            week52Low,
            allTimeHigh,
            allTimeLow,
            peTtm,
            peStatic,
            pbRatio,
            bidRatio,
            volumeRatio,
            avgPrice,
            beta,
            marketCap,
            totalShares,
            floatMarketCap,
            floatShares,
            amplitude,
            dividendTtm,
            dividendYieldTtm,
            highPrice,
            lowPrice,
            turnover_24,
            volume_24,
        }
    }, [balanceItem.book_value_per_share, contract, detail, overview, price])

    const priceColor =
        maskQuoteForOpening || !hasNumericQuote(changePercent)
            ? colors.text
            : Number(changePercent) < 0
              ? downColor
              : upColor
    // 盘前盘后数据
    const afterMarket = useMemo(() => {
        const preData = contract.pre_market_data ?? detail.pre_market_data
        const postData = contract.after_market_data ?? detail.after_market_data
        const preEmpty = isEmptyObject(preData)
        const postEmpty = isEmptyObject(postData)
        if (preEmpty && postEmpty) return null

        let data
        let sessionLabel
        if (!preEmpty && !postEmpty) {
            const preTime = Number(preData.update_time) || 0
            const postTime = Number(postData.update_time) || 0
            if (postTime >= preTime) {
                data = postData
                sessionLabel = t('trade_quote_post_market')
            } else {
                data = preData
                sessionLabel = t('trade_quote_pre_market')
            }
        } else if (!preEmpty) {
            data = preData
            sessionLabel = t('trade_quote_pre_market')
        } else {
            data = postData
            sessionLabel = t('trade_quote_post_market')
        }

        return {
            changeAmount: data.change_amount,
            changePercent: data.change_percent,
            openPrice: data.open_price,
            serverUpdateTime: data.update_time, // 保留原始时间戳用于校准
            sessionLabel,
        }
    }, [
        contract.pre_market_data,
        contract.after_market_data,
        detail.pre_market_data,
        detail.after_market_data,
        t,
    ])

    // 首次拿到 serverUpdateTime 时校准偏差，之后每 30s 用本地时钟推算美东时间
    useEffect(() => {
        const serverTs = afterMarket?.serverUpdateTime
        if (!hasValue(serverTs)) {
            setEasternTime(null)
            serverOffsetRef.current = null
            return
        }

        // 首次校准：服务器时间戳与本地的偏差
        if (serverOffsetRef.current === null) {
            serverOffsetRef.current = calcServerOffset(serverTs)
        }

        const tick = () => {
            const calibratedNow = Date.now() + serverOffsetRef.current
            setEasternTime(formatEasternTime(calibratedNow))
        }

        tick() // 立即执行一次
        const timer = setInterval(tick, EASTERN_TIME_REFRESH_INTERVAL)
        return () => clearInterval(timer)
    }, [afterMarket?.serverUpdateTime])

    const hasAfterMarketData = afterMarket != null
    const change_amount = afterMarket?.changeAmount
    const change_percent = afterMarket?.changePercent
    const open_price = afterMarket?.openPrice
    const showAfterMarketText = afterMarket?.sessionLabel ?? ''

    const afterMarketColor =
        afterMarket && hasValue(change_percent)
            ? Number(change_percent) < 0
                ? downColor
                : upColor
            : afterMarket && hasValue(change_amount)
              ? Number(change_amount) < 0
                  ? downColor
                  : upColor
              : upColor

    const afterMarketPriceText = hasValue(open_price)
        ? `${formatNumberWithCommasFixed2(open_price, '--', precision)}USD`
        : null

    const afterMarketChangeText = hasValue(change_amount)
        ? `${Number(change_amount) > 0 ? '+' : ''}${truncateDecimals5(change_amount, 2)}`
        : null

    const afterMarketChangePercentText = hasValue(change_percent)
        ? `${Number(change_percent) > 0 ? '+' : ''}${truncateDecimals5(change_percent, 2)}%`
        : null

    const afterMarketTimeText = hasValue(easternTime)
        ? `${easternTime} ${t('trade_quote_eastern_time')}`
        : null

    const priceText =
        maskQuoteForOpening || 
        !hasNumericQuote(price) ||
        Number(price) === 0
            ? '--'
            : formatNumberWithCommasFixed2(price, '--', precision)

    const approxPriceText =
        maskQuoteForOpening || !hasNumericQuote(approxPrice)
            ? '--'
            : formatNumberWithCommasFixed2(approxPrice, '--', precision)

    const changeText = (() => {
        if (maskQuoteForOpening || isMiniTickerDashPlaceholder(changePercent)) return null
        if (!hasNumericQuote(changePercent)) return null
        return `${Number(changePercent) > 0 ? '+' : ''}${truncateDecimals5(changePercent, 2)}%`
    })()
    const shouldShowChangeMeta =
        maskQuoteForOpening ||
        isMiniTickerDashPlaceholder(changePercent) ||
        hasNumericQuote(changePercent) ||
        showCompactContractPrice
    const changeMetaText =
        maskQuoteForOpening || isMiniTickerDashPlaceholder(changePercent)
            ? '--'
            : changeText || '--'

    const markPriceText =
        maskQuoteForOpening ||
        !hasNumericQuote(markPrice) ||
        Number(markPrice) === 0
            ? '--'
            : formatNumberWithCommasFixed2(markPrice, '--', precision)

    const indexPriceText =
        maskQuoteForOpening || !hasNumericQuote(indexPrice)
            ? '--'
            : formatNumberWithCommasFixed2(indexPrice, '--', precision)

    const displayPrice = useMemo(() => {
        if (!isContractMode) return priceText
        if (selectedPriceType === PRICE_DISPLAY_TYPES.MARK) {
            return markPriceText
        }
        // if (selectedPriceType === PRICE_DISPLAY_TYPES.INDEX) {
        //     return indexPriceText
        // }
        return priceText
    }, [isContractMode, priceText, markPriceText, selectedPriceType])

    const secondaryPriceText = useMemo(() => {
        if (!isContractMode) return priceText
        if (selectedPriceType === PRICE_DISPLAY_TYPES.LATEST) {
            return markPriceText
        }
        return priceText
    }, [isContractMode, markPriceText, priceText, selectedPriceType])

    const formatPriceValue = (value, { minZero = false } = {}) => {
        if (maskQuoteForOpening) return '--'
        if (!isExtInfoValid) return '--'
        if (isMiniTickerDashPlaceholder(value)) return '--'
        if (!hasValue(value)) return '--'

        const num = Number(value)
        const displayValue = minZero && Number.isFinite(num) && num < 0 ? 0 : value

        return formatNumberWithCommasFixed2(displayValue, '--', precision)
    }

    const formatBigValue = (value) => {
        if (maskQuoteForOpening) return '--'
        if (!isExtInfoValid) return '--'
        if (isMiniTickerDashPlaceholder(value)) return '--'
        const formatted = fmtLocaleBigNumber(value, i18n.language)
        return formatted ?? '--'
    }

    const formatPlainValue = (value, digits = 2) => {
        if (maskQuoteForOpening) return '--'
        if (!isExtInfoValid) return '--'
        if (isMiniTickerDashPlaceholder(value)) return '--'
        const formatted = fmtNum(digits)(value)
        return formatted ?? '--'
    }

    const formatPercentValue = (value, alreadyPercent = false) => {
        if (maskQuoteForOpening) return '--'
        if (!isExtInfoValid) return '--'
        if (isMiniTickerDashPlaceholder(value)) return '--'
        if (!hasValue(value)) return '--'
        const numberValue = Number(value)
        if (!Number.isFinite(numberValue)) return '--'
        if (alreadyPercent) {
            return fmtPercentRaw(numberValue) ?? '--'
        }
        if (Math.abs(numberValue) <= 1 && numberValue !== 0) {
            return fmtPercentRaw(numberValue * 100) ?? '--'
        }
        return fmtPercentRaw(numberValue) ?? '--'
    }

    const formatContract24hPrice = (value) => {
        if (maskQuoteForOpening || isMiniTickerDashPlaceholder(value) || !hasNumericQuote(value)) {
            return '$--'
        }
        return '$' + formatNumberWithCommasFixed2(value, '--', precision)
    }

    const formatContract24hBigValue = (value) => {
        if (maskQuoteForOpening || isMiniTickerDashPlaceholder(value) || !hasValue(value)) {
            return '--'
        }
        return fmtLocaleBigNumber(value, i18n.language) ?? '--'
    }

    const contractBaseSymbol = formatMarketCryptoSpotBaseSymbol(contract?.symbol ?? detail?.symbol)

    const contractCompactStatsItems = [
        {
            label: t('stonks_detail_24h_high'),
            value: formatContract24hPrice(metrics.highPrice),
        },
        {
            label: t('stonks_detail_24h_low'),
            value: formatContract24hPrice(metrics.lowPrice),
        },
        {
            label: contractBaseSymbol
                ? `${t('stonks_detail_24h_volume')} (${contractBaseSymbol})`
                : t('stonks_detail_24h_volume'),
            value: formatContract24hBigValue(metrics.volume_24),
        },
        {
            label: `${t('stonks_detail_24h_turnover')} (USDT)`,
            value: formatContract24hBigValue(metrics.turnover_24),
        },
    ]

    const topMiddleItems = [
        { label: t('trade_quote_high'), value: formatPriceValue(metrics.high) },
        { label: t('trade_quote_today_open'), value: formatPriceValue(metrics.open) },
    ]

    const topRightItems = [
        { label: t('trade_quote_low'), value: formatPriceValue(metrics.low) },
        { label: t('trade_quote_prev_close'), value: formatPriceValue(metrics.preclose) },
    ]

    const expandedCol1 = [
        { label: t('trade_quote_turnover'), value: formatBigValue(metrics.turnover) },
        { label: t('commonall_filter_title_volume'), value: formatBigValue(metrics.volume) },
        {
            label: t('trade_quote_turnover_rate'),
            value: formatPercentValue(metrics.turnoverRate, true),
        },
        {
            label: t('stonks_detail_52w_high'),
            value: formatPriceValue(metrics.week52High, { minZero: true }),
        },
        {
            label: t('stonks_detail_52w_low'),
            value: formatPriceValue(metrics.week52Low, { minZero: true }),
        },
        {
            label: t('trade_quote_all_time_high'),
            value: formatPriceValue(metrics.allTimeHigh, { minZero: true }),
        },
        {
            label: t('trade_quote_all_time_low'),
            value: formatPriceValue(metrics.allTimeLow, { minZero: true }),
        },
    ]

    const expandedCol2 = [
        { label: t('trade_quote_high'), value: formatPriceValue(metrics.high) },
        { label: t('trade_quote_today_open'), value: formatPriceValue(metrics.open) },
        { label: t('stonks_overview_pe_ttm'), value: formatPlainValue(metrics.peTtm) },
        { label: t('trade_quote_pe_static'), value: formatPlainValue(metrics.peStatic) },
        { label: t('stonks_detail_pb_ratio'), value: formatPlainValue(metrics.pbRatio) },
        { label: t('trade_quote_bid_ratio'), value: formatPercentValue(metrics.bidRatio) },
        { label: t('trade_quote_volume_ratio'), value: formatPlainValue(metrics.volumeRatio) },
        { label: t('trade_quote_avg_price'), value: formatPriceValue(metrics.avgPrice) },
        {
            label: t('trade_quote_dividend_yield_ttm'),
            value: formatPercentValue(metrics.dividendYieldTtm, true),
        },
        // { label: t('trade_quote_beta'), value: formatPlainValue(metrics.beta) },
    ]

    const expandedCol3 = [
        { label: t('trade_quote_low'), value: formatPriceValue(metrics.low) },
        { label: t('trade_quote_prev_close'), value: formatPriceValue(metrics.preclose) },
        { label: t('stonks_detail_total_market_cap'), value: formatBigValue(metrics.marketCap) },
        { label: t('stonks_detail_total_shares'), value: formatBigValue(metrics.totalShares) },
        { label: t('trade_quote_float_market_cap'), value: formatBigValue(metrics.floatMarketCap) },
        { label: t('trade_quote_float_shares'), value: formatBigValue(metrics.floatShares) },
        { label: t('trade_quote_amplitude'), value: formatPercentValue(metrics.amplitude) },
        { label: t('trade_quote_dividend_ttm'), value: formatPlainValue(metrics.dividendTtm) },
    ]

    const expandedDetailOffset = 2
    const expandedEnRows = expandedCol1.map((leftItem, index) => ({
        left: leftItem,
        middle: expandedCol2[index + expandedDetailOffset],
        right: expandedCol3[index + expandedDetailOffset],
    }))

    const renderPriceBlock = (compact = false) => (
        <View
            style={[
                styles.priceBlock,
                compact &&
                    (isContractMode
                        ? styles.priceBlockCompactWithSelector
                        : styles.priceBlockCompact),
                isCryptoContractMode && styles.priceBlockContractMode,
            ]}
        >
            {isContractMode ? (
                <Pressable
                    style={styles.priceTypeSelector}
                    onPress={() => priceTypeSheetRef.current?.open()}
                    hitSlop={8}
                    accessibilityRole="button"
                >
                    <AppText
                        style={styles.priceTypeLabel}
                        fontFamily="regular"
                        useFontForAllLanguages
                        numberOfLines={1}
                    >
                        {selectedPriceTypeLabel}
                    </AppText>
                    <Icon size={scaleUp(18)} icon="&#xe62a;" style={{ color: colors.subtleText }} />
                </Pressable>
            ) : null}
            {httpQuoteReady ? (
                <AppText
                    style={[
                        compact ? styles.priceValueCompact : styles.priceValue,
                        styles.priceValueAutoFit,
                        { color: priceColor },
                    ]}
                    fontFamily="medium"
                    useFontForAllLanguages
                    numberOfLines={1}
                >
                    {displayPrice}
                </AppText>
            ) : (
                renderQuoteSkeleton(
                    compact ? styles.priceValueSkeletonCompact : styles.priceValueSkeleton,
                )
            )}

            <View style={[styles.priceMetaRow, compact && styles.priceMetaRowCompact]}>
                {httpQuoteReady ? (
                    <>
                        <AppText
                            style={[
                                compact ? styles.priceMetaTextCompact : styles.priceMetaText,
                                isCryptoContractMode && styles.priceMetaPrimaryTextNoWrap,
                            ]}
                            fontFamily="medium"
                            useFontForAllLanguages
                            numberOfLines={1}
                        >
                            {`≈$${secondaryPriceText}`}
                        </AppText>
                        {shouldShowChangeMeta ? (
                            <AppText
                                style={[
                                    compact ? styles.priceMetaTextCompact : styles.priceMetaText,
                                    hasNumericQuote(changePercent) ? { color: priceColor } : null,
                                ]}
                                fontFamily="medium"
                                useFontForAllLanguages
                                numberOfLines={1}
                            >
                                {changeMetaText}
                            </AppText>
                        ) : null}
                    </>
                ) : (
                    renderQuoteSkeleton(
                        compact ? styles.priceMetaSkeletonCompact : styles.priceMetaSkeleton,
                    )
                )}
            </View>
        </View>
    )

    const renderZhInlineMetric = (item, index, compact = false, customMetricStyle) => {
        if (!item) return null

        return (
            <View
                key={`${item.label}-${index}`}
                style={[
                    styles.zhInlineMetric,
                    compact && styles.zhInlineMetricCompact,
                    !compact && !customMetricStyle && styles.zhInlineMetricDetail,
                    customMetricStyle,
                ]}
            >
                <AppText
                    style={styles.zhInlineLabel}
                    fontFamily="regular"
                    useFontForAllLanguages
                    numberOfLines={1}
                >
                    {formatZhLabel(item.label)}
                </AppText>
                {httpQuoteReady ? (
                    <AppText
                        style={styles.zhInlineValue}
                        fontFamily="medium"
                        useFontForAllLanguages
                        numberOfLines={1}
                    >
                        {item.value}
                    </AppText>
                ) : (
                    renderQuoteSkeleton(styles.zhInlineValueSkeleton)
                )}
            </View>
        )
    }

    const renderEnStackMetric = (item, index, compact = false, align = 'left', customStyle) => {
        if (!item) return null

        return (
            <View
                key={`${item.label}-${index}`}
                style={[
                    styles.enStackMetric,
                    compact ? styles.enStackMetricCompact : styles.enStackMetricDetail,
                    align === 'right' && styles.enStackMetricRight,
                    customStyle,
                ]}
            >
                <AppText
                    style={[styles.enStackLabel, align === 'right' && styles.enStackLabelRight]}
                    fontFamily="regular"
                    useFontForAllLanguages
                    numberOfLines={1}
                >
                    {item.label}
                </AppText>
                {httpQuoteReady ? (
                    <AppText
                        style={[styles.enStackValue, align === 'right' && styles.enStackValueRight]}
                        fontFamily="medium"
                        useFontForAllLanguages
                        numberOfLines={1}
                    >
                        {item.value}
                    </AppText>
                ) : (
                    renderQuoteSkeleton([
                        styles.enStackValueSkeleton,
                        align === 'right' && styles.enStackValueSkeletonRight,
                    ])
                )}
            </View>
        )
    }

    const renderThreeColumns = (columns, rowStyle) => (
        <View style={[styles.threeColumnRow, rowStyle]}>
            {columns.map((content, index) => (
                <View
                    key={`column-${index}`}
                    style={[styles.column, index < columns.length - 1 && styles.columnGap]}
                >
                    {content}
                </View>
            ))}
        </View>
    )

    const renderZhInlineColumn = (items, compact = false, columnStyle, metricStyle) => (
        <View style={[styles.zhInlineColumn, compact && styles.zhInlineColumnCompact, columnStyle]}>
            {items.map((item, index) => renderZhInlineMetric(item, index, compact, metricStyle))}
        </View>
    )

    const zhInlineColumnCompactStyle = isContractMode
        ? styles.zhInlineColumnCompactContract
        : styles.zhInlineColumnCompact

    const renderEnStackColumn = (items, compact = false, align = 'left', columnStyle) => (
        <View style={[styles.enStackColumn, columnStyle]}>
            {items.map((item, index) => renderEnStackMetric(item, index, compact, align))}
        </View>
    )

    const renderCollapsedZh = () =>
        renderThreeColumns(
            [
                renderPriceBlock(true),
                renderZhInlineColumn(topMiddleItems, true, zhInlineColumnCompactStyle),
                renderZhInlineColumn(topRightItems, true, zhInlineColumnCompactStyle),
            ],
            styles.zhTopRow,
        )

    const renderCollapsedEn = () => (
        <View style={styles.enCollapsedRow}>
            <View style={styles.enCollapsedPriceCol}>{renderPriceBlock(false)}</View>
            <View style={styles.enCollapsedMiddleCol}>
                {renderEnStackColumn(topMiddleItems, true, 'left', styles.enCollapsedInnerCol)}
            </View>
            <View style={styles.enCollapsedRightCol}>
                {renderEnStackColumn(topRightItems, true, 'right', styles.enCollapsedRightInnerCol)}
            </View>
        </View>
    )

    const renderExpandedZh = () => (
        <View>
            {renderThreeColumns(
                [
                    renderPriceBlock(true),
                    renderZhInlineColumn(topMiddleItems, true, zhInlineColumnCompactStyle),
                    renderZhInlineColumn(topRightItems, true, zhInlineColumnCompactStyle),
                ],
                styles.zhTopRow,
            )}

            {renderThreeColumns(
                [
                    renderZhInlineColumn(expandedCol1, false),
                    renderZhInlineColumn(expandedCol2.slice(2), false),
                    renderZhInlineColumn(expandedCol3.slice(2), false),
                ],
                styles.zhExpandedGrid,
            )}
        </View>
    )

    const renderExpandedEn = () => (
        <View>
            <View style={styles.enCollapsedRow}>
                <View style={styles.enCollapsedPriceCol}>{renderPriceBlock(false)}</View>
                <View style={styles.enCollapsedMiddleCol}>
                    {renderEnStackColumn(topMiddleItems, true, 'left', styles.enCollapsedInnerCol)}
                </View>
                <View style={styles.enCollapsedRightCol}>
                    {renderEnStackColumn(
                        topRightItems,
                        true,
                        'right',
                        styles.enCollapsedRightInnerCol,
                    )}
                </View>
            </View>

            <View style={styles.enExpandedDetailsGroup}>
                {expandedEnRows.map((row, index) => (
                    <View
                        key={`en-expanded-row-${index}`}
                        style={[
                            styles.enExpandedDetailsRow,
                            index < expandedEnRows.length - 1 && styles.enExpandedDetailsRowGap,
                        ]}
                    >
                        <View style={styles.enCollapsedPriceCol}>
                            {renderEnStackMetric(
                                row.left,
                                index,
                                false,
                                'left',
                                styles.enExpandedMetricFlat,
                            )}
                        </View>
                        <View style={styles.enExpandedMiddleCol}>
                            {renderEnStackMetric(
                                row.middle,
                                index,
                                false,
                                'left',
                                styles.enExpandedMetricFlat,
                            )}
                        </View>
                        <View style={styles.enExpandedRightCol}>
                            {renderEnStackMetric(
                                row.right,
                                index,
                                false,
                                'right',
                                styles.enExpandedMetricFlat,
                            )}
                        </View>
                    </View>
                ))}
            </View>
        </View>
    )

    return (
        <View style={styles.root}>
            {showCompactContractPrice ? (
                <View style={styles.contractOnlyPriceRow}>
                    <View style={styles.contractPriceCol}>{renderPriceBlock(false)}</View>
                    <View style={styles.contractStatsCol}>
                        {renderZhInlineColumn(
                            contractCompactStatsItems,
                            false,
                            styles.contractStatsColumn,
                            styles.contractStatsMetric,
                        )}
                    </View>
                </View>
            ) : (
                <View>
                    <Pressable
                        onPress={() => setExpanded((prev) => !prev)}
                        style={styles.toggleArea}
                        accessibilityRole="button"
                    >
                        {!expanded ? (isZh ? renderCollapsedZh() : renderCollapsedEn()) : null}
                        {expanded ? (isZh ? renderExpandedZh() : renderExpandedEn()) : null}

                        <View style={styles.toggleButton}>
                            <View style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }}>
                                <ChevronDownIcon width={pf(9)} height={pf(6)} />
                            </View>
                        </View>
                    </Pressable>
                    {hasAfterMarketData && (
                        <View style={styles.afterMarketRow}>
                            <View style={styles.afterMarketLeft}>
                                <AppText style={styles.afterMarketLabel} numberOfLines={1}>
                                    {showAfterMarketText}
                                </AppText>
                                {afterMarketPriceText ? (
                                    <AppText
                                        style={[
                                            styles.afterMarketValue,
                                            { color: afterMarketColor },
                                        ]}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                        numberOfLines={1}
                                    >
                                        {afterMarketPriceText}
                                    </AppText>
                                ) : null}
                                {afterMarketChangeText ? (
                                    <AppText
                                        style={[
                                            styles.afterMarketValue,
                                            { color: afterMarketColor },
                                        ]}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                        numberOfLines={1}
                                    >
                                        {afterMarketChangeText}
                                    </AppText>
                                ) : null}
                                {afterMarketChangePercentText ? (
                                    <AppText
                                        style={[
                                            styles.afterMarketValue,
                                            { color: afterMarketColor },
                                        ]}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                        numberOfLines={1}
                                    >
                                        {afterMarketChangePercentText}
                                    </AppText>
                                ) : null}
                            </View>
                            {afterMarketTimeText ? (
                                <AppText style={styles.afterMarketTime} numberOfLines={1}>
                                    {afterMarketTimeText}
                                </AppText>
                            ) : null}
                        </View>
                    )}
                </View>
            )}
            {isContractMode ? (
                <BottomCard
                    ref={priceTypeSheetRef}
                    scrollEnabled={false}
                    enableDynamicSizing
                    name="tradeQuotePriceTypePicker"
                >
                    {priceTypeOptions.map((option, index) => (
                        <Pressable
                            key={option.key}
                            style={[
                                styles.priceTypeSheetRow,
                                index === priceTypeOptions.length - 1 &&
                                    styles.priceTypeSheetRowLast,
                            ]}
                            onPress={() => handlePriceTypeSelect(option.key)}
                        >
                            <AppText
                                style={styles.priceTypeSheetText}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {option.label}
                            </AppText>
                            {selectedPriceType === option.key ? (
                                <ChooseIcon size={ps(16)} fill={colors.text} />
                            ) : null}
                        </Pressable>
                    ))}
                </BottomCard>
            ) : null}
        </View>
    )
}

const createStyles = (colors) =>
    StyleSheet.create({
        root: {
            paddingHorizontal: ps(20),
            paddingTop: pv(8),
            paddingBottom: pv(4),
        },
        threeColumnRow: {
            flexDirection: 'row',
            width: '100%',
        },
        column: {
            flex: 1,
            minWidth: 0,
        },
        columnGap: {
            marginRight: ps(12),
        },
        priceBlock: {
            minWidth: 0,
            alignSelf: 'stretch',
            width: '100%',
        },
        priceBlockContractMode: {
            width: '100%',
            alignSelf: 'stretch',
        },
        priceTypeSelector: {
            flexDirection: 'row',
            alignItems: 'center',
            alignSelf: 'flex-start',
            marginBottom: pv(4),
        },
        priceTypeLabel: {
            fontSize: pf(10),
            lineHeight: pf(14),
            color: colors.subtleText,
        },
        priceTypeSheetRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: pv(16),
        },
        priceTypeSheetRowLast: {
            borderBottomWidth: 0,
        },
        priceTypeSheetText: {
            fontSize: pf(15),
            lineHeight: pf(20),
            color: colors.text,
        },
        contractOnlyPriceRow: {
            flexDirection: 'row',
            width: '100%',
            justifyContent: 'space-between',
            alignItems: 'stretch',
        },
        contractPriceCol: {
            width: ps(145),
            marginRight: ps(12),
            justifyContent: 'center',
        },
        contractStatsCol: {
            width: ps(147),
            justifyContent: 'center',
        },
        contractStatsColumn: {
            justifyContent: 'space-between',
            // gap: pv(4),
        },
        contractStatsMetric: {
            minHeight: pv(14),
        },
        enCollapsedPriceCol: {
            width: ps(145),
            flexDirection: 'column',
            alignItems: 'flex-start',
            justifyContent: 'center',
            marginRight: ps(12),
        },
        enCollapsedMiddleCol: {
            flex: 1,
            minWidth: 0,
            justifyContent: 'flex-start',
            marginRight: ps(12),
        },
        enCollapsedRightCol: {
            flex: 1,
            minWidth: 0,
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'flex-end',
            alignSelf: 'stretch',
        },
        enCollapsedInnerCol: {
            justifyContent: 'center',
            alignSelf: 'stretch',
        },
        enCollapsedRightInnerCol: {
            justifyContent: 'center',
            alignItems: 'flex-end',
            alignSelf: 'stretch',
        },
        priceBlockCompact: {
            height: pv(44),
            justifyContent: 'space-between',
        },
        priceValue: {
            fontSize: pf(28),
            lineHeight: pf(38),
            fontWeight: '600',
            includeFontPadding: false,
        },
        priceValueSkeleton: {
            width: ps(140),
            height: pv(32),
            borderRadius: ps(4),
            marginTop: pv(2),
        },
        priceValueSkeletonCompact: {
            width: ps(100),
            height: pv(24),
            borderRadius: ps(4),
        },
        priceValueCompact: {
            fontSize: pf(20),
            lineHeight: pf(30),
            fontWeight: '500',
            includeFontPadding: false,
        },
        priceValueAutoFit: {
            flexShrink: 1,
            width: '100%',
        },
        priceMetaRow: {
            flexDirection: 'row',
            alignItems: 'center',
            flexWrap: 'nowrap',
            marginTop: pv(6),
        },
        priceMetaRowCompact: {
            marginTop: 0,
        },
        priceMetaSkeleton: {
            width: ps(160),
            height: pv(16),
            borderRadius: ps(4),
            marginTop: pv(4),
        },
        // 中文三列折叠态左列较窄，避免骨架横向溢出遮住右侧「今开/昨收」等指标
        priceMetaSkeletonCompact: {
            width: ps(90),
            height: pv(14),
            borderRadius: ps(4),
        },
        priceMetaText: {
            fontSize: pf(11),
            color: colors.text,
            fontWeight: '500',
            includeFontPadding: false,
            marginRight: ps(6),
        },
        priceMetaTextCompact: {
            fontSize: pf(11),
            lineHeight: pf(14),
            color: colors.text,
            fontWeight: '500',
            includeFontPadding: false,
            marginRight: ps(6),
        },
        priceMetaPrimaryTextNoWrap: {
            flexShrink: 1,
            minWidth: 0,
        },
        zhTopRow: {
            alignItems: 'stretch',
        },
        zhInlineColumn: {
            width: '100%',
        },
        zhInlineColumnCompact: {
            height: pv(38),
            justifyContent: 'space-between',
        },
        zhInlineMetric: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            minWidth: 0,
        },
        zhInlineMetricCompact: {
            minHeight: pv(16),
        },
        zhInlineMetricDetail: {
            marginBottom: pv(6),
        },
        zhInlineLabel: {
            fontSize: pf(11),
            color: colors.subtleText,
            includeFontPadding: false,
            flexShrink: 1,
            marginRight: ps(8),
        },
        zhInlineValue: {
            fontSize: pf(11),
            color: colors.text,
            fontWeight: '500',
            includeFontPadding: false,
            textAlign: 'right',
            flexShrink: 0,
        },
        zhInlineValueSkeleton: {
            width: ps(52),
            height: pv(11),
            borderRadius: ps(2),
            flexShrink: 0,
        },
        zhExpandedGrid: {
            marginTop: pv(6),
            alignItems: 'flex-start',
        },
        enCollapsedRow: {
            flexDirection: 'row',
            width: '100%',
            alignItems: 'flex-start',
        },
        enExpandedRow: {
            flexDirection: 'row',
            width: '100%',
            alignItems: 'flex-start',
        },
        enExpandedDetailsRow: {
            flexDirection: 'row',
            width: '100%',
            alignItems: 'flex-start',
        },
        enExpandedDetailsRowGap: {
            marginBottom: pv(6),
        },
        enExpandedDetailsGroup: {
            marginTop: pv(6),
        },
        enExpandedMiddleCol: {
            flex: 1,
            minWidth: 0,
            marginRight: ps(12),
        },
        enExpandedRightCol: {
            flex: 1,
            minWidth: 0,
            flexDirection: 'column',
            alignItems: 'flex-end',
            alignSelf: 'stretch',
        },
        enExpandedRightDetailCol: {
            alignItems: 'flex-end',
            alignSelf: 'stretch',
        },
        enStackColumn: {
            width: '100%',
        },
        enStackMetric: {
            minWidth: 0,
        },
        enStackMetricRight: {
            alignItems: 'flex-end',
        },
        enStackMetricCompact: {
            marginBottom: pv(6),
        },
        enStackMetricDetail: {
            marginBottom: pv(12),
        },
        enExpandedMetricFlat: {
            marginBottom: 0,
        },
        enStackLabel: {
            fontSize: pf(11),
            lineHeight: pf(14),
            color: colors.subtleText,
            includeFontPadding: false,
        },
        enStackLabelRight: {
            textAlign: 'right',
        },
        enStackValue: {
            fontSize: pf(11),
            color: colors.text,
            fontWeight: '500',
            includeFontPadding: false,
            marginTop: pv(2),
        },
        enStackValueRight: {
            textAlign: 'right',
        },
        enStackValueSkeleton: {
            width: ps(52),
            height: pv(11),
            borderRadius: ps(2),
            marginTop: pv(2),
        },
        enStackValueSkeletonRight: {
            alignSelf: 'flex-end',
        },
        toggleArea: {
            width: '100%',
        },
        toggleButton: {
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: pv(6),
            paddingBottom: pv(2),
        },
        afterMarketRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: pv(18),
        },
        afterMarketLeft: {
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            marginRight: ps(8),
        },
        afterMarketLabel: {
            fontSize: pf(11),
            color: colors.text,
            includeFontPadding: false,
            marginRight: ps(6),
            flexShrink: 0,
        },
        afterMarketValue: {
            fontSize: pf(11),
            fontWeight: '500',
            includeFontPadding: false,
            marginRight: ps(6),
            flexShrink: 0,
        },
        afterMarketTime: {
            fontSize: pf(11),
            color: colors.text,
            includeFontPadding: false,
            flexShrink: 0,
            textAlign: 'right',
        },
    })

export default memo(TradeQuoteStatsPanel)
