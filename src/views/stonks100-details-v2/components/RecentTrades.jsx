import { View, StyleSheet, ScrollView } from 'react-native'
import { useState, useEffect, useRef, useCallback, memo } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsFocused } from '@react-navigation/native'
import { emitter } from '@/utils/bus'
import { stockhomeTradesLatest } from '@/api/us-trade'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
import AppText from '@/components/AppText'

const scaleUp = (n) => proportionalScale(n)
const scaleUpVertical = (n) => proportionalVerticalScale(n)
const scaleUpFont = (n) => proportionalFontScale(n)

const MAX_TRADES = 100
const PLACEHOLDER_ROW_COUNT = 20
const PLACEHOLDER_ROWS = Array.from({ length: PLACEHOLDER_ROW_COUNT }, (_, i) => ({
    time: '--',
    price: '--',
    volume: '--',
    ts: `__ph__${i}`,
}))

const formatTime = (ts) => {
    if (!ts) return '--'
    const d = new Date(Number(ts))
    const hh = String(d.getHours()).padStart(2, '0')
    const mm = String(d.getMinutes()).padStart(2, '0')
    return `${hh}:${mm}`
}

const formatVolume = (vol) => {
    const n = Number(vol)
    if (!n || n <= 0) return '0'
    if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`
    if (n >= 1e3) return `${(n / 1e3).toFixed(2)}K`
    return String(Number(n.toFixed(2)))
}

const TradeRow = memo(({ time, price, volume, hasLargePrice }) => (
    <View style={styles.row}>
        <AppText
            className="text-[--color-text]"
            style={styles.cellTime}
            fontFamily="regular"
            useFontForAllLanguages
        >
            {time}
        </AppText>
        <AppText
            className="text-[--color-text]"
            style={hasLargePrice ? styles.cellPriceWide : styles.cellPrice}
            numberOfLines={1}
            fontFamily="regular"
            useFontForAllLanguages
        >
            {price}
        </AppText>
        <AppText
            className="text-[--color-text]"
            style={hasLargePrice ? styles.cellVolumeNarrow : styles.cellVolume}
            fontFamily="regular"
            useFontForAllLanguages
        >
            {volume}
        </AppText>
    </View>
))

const RecentTrades = memo(({ symbol, height }) => {
    const { t } = useTranslation()
    const isFocused = useIsFocused()
    const [trades, setTrades] = useState([])
    const tradesRef = useRef([])

    const fetchLatest = useCallback(async () => {
        if (!symbol) return
        try {
            const res = await stockhomeTradesLatest(symbol)
            console.log('res trades latest', res)
            if (res?.extra?.code === 0 && Array.isArray(res.data)) {
                const seen = new Set()
                const list = []
                for (const item of res.data) {
                    const tp = item.trade_price ?? item.price
                    const tt = item.trade_timestamp || item.timestamp
                    const tv = item.trade_volume ?? item.volume
                    if (!tp || Number(tp) === 0) continue
                    if (!tv || Number(tv) === 0) continue
                    const dedupeKey = `${tt}_${tp}_${tv}`
                    if (seen.has(dedupeKey)) continue
                    seen.add(dedupeKey)
                    list.push({
                        time: formatTime(tt),
                        price: tp,
                        volume: formatVolume(item.trade_volume ?? item.volume ?? 0),
                        ts: tt,
                    })
                }
                list.sort((a, b) => Number(b.ts) - Number(a.ts))
                list.length = Math.min(list.length, MAX_TRADES)
                tradesRef.current = list
                setTrades(list)
            }
        } catch (e) {
            console.error('fetchLatestTrades error:', e)
        }
    }, [symbol])

    useEffect(() => {
        if (!isFocused || !symbol) return
        fetchLatest()
    }, [symbol, isFocused, fetchLatest])

    useEffect(() => {
        if (!isFocused || !symbol) return
        const handler = (msg) => {
            if (!msg) return
            const msgSymbol = msg?.symbol || ''
            const isMatch =
                msgSymbol.includes(symbol) || msgSymbol.includes(symbol.replace('.M', ''))

            if (!isMatch) return

            const tp = msg.trade_price
            const tv = msg.trade_volume
            const tt = msg.trade_timestamp || msg.timestamp
            if (tp == null || tv == null) return
            if (Number(tp) === 0) return
            if (Number(tv) === 0) return
            if (tradesRef.current.length > 0 && tradesRef.current[0].ts === tt) return

            const entry = {
                time: formatTime(tt),
                price: tp,
                volume: formatVolume(tv),
                ts: tt,
            }
            const next = [entry, ...tradesRef.current].slice(0, MAX_TRADES)
            tradesRef.current = next
            setTrades(next)
        }

        emitter.on('kline', handler)
        return () => emitter.off('kline', handler)
    }, [symbol, isFocused])

    const hasLargeTradePrice = trades.some((item) => Math.abs(Number(item.price) || 0) >= 1000)

    const rowsToRender = trades.length > 0 ? trades : PLACEHOLDER_ROWS

    const headerPriceStyle = hasLargeTradePrice ? styles.headerCellPriceWide : styles.headerCellPrice
    const headerVolStyle = hasLargeTradePrice ? styles.headerCellVolNarrow : styles.headerCellVol

    return (
        <View style={[styles.container, typeof height === 'number' && height > 0 && { height }]}>
            <View style={styles.header}>
                <AppText
                    className="text-[--color-text-subtle]"
                    style={[styles.headerText, styles.headerCellTime]}
                    fontFamily="medium"
                >
                    {t('commonall_text_title_time')}
                </AppText>
                <AppText
                    className="text-[--color-text-subtle]"
                    style={[styles.headerText, headerPriceStyle]}
                    fontFamily="medium"
                >
                    {t('rwa_price_label')}
                </AppText>
                <AppText
                    className="text-[--color-text-subtle]"
                    style={[styles.headerText, headerVolStyle]}
                    fontFamily="medium"
                >
                    {t('rwa_currency_unit_qty')}
                </AppText>
            </View>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled
            >
                {rowsToRender.map((item, idx) => (
                    <TradeRow
                        key={`${idx}-${item.ts}-${item.price}`}
                        time={item.time}
                        price={typeof item.price === 'number' ? item.price.toFixed(2) : item.price}
                        volume={item.volume}
                        hasLargePrice={hasLargeTradePrice}
                    />
                ))}
            </ScrollView>
        </View>
    )
})

const styles = StyleSheet.create({
    container: {
        flex: 1,
        minHeight: 0,
        marginLeft: scaleUp(8),
        overflow: 'hidden',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingBottom: scaleUpVertical(6),
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.06)',
    },
    headerText: {
        fontSize: scaleUpFont(11),
        fontWeight: '500',
    },
    headerCellTime: {
        flex: 3,
        textAlign: 'left',
    },
    headerCellPrice: {
        flex: 3,
        textAlign: 'left',
    },
    headerCellPriceWide: {
        flex: 4,
        textAlign: 'left',
    },
    headerCellVol: {
        flex: 3,
        textAlign: 'right',
    },
    headerCellVolNarrow: {
        flex: 2,
        textAlign: 'right',
    },
    scrollView: {
        flex: 1,
    },
    /** 底部略垫高，避免最后一行贴 ScrollView 下沿被裁；与左侧按钮底对齐依赖父级 stretch */
    scrollContent: {
        paddingBottom: scaleUpVertical(6),
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: scaleUpVertical(4),
    },
    cellTime: {
        flex: 3,
        fontSize: scaleUpFont(11),
        textAlign: 'left',
    },
    cellPrice: {
        flex: 3,
        fontSize: scaleUpFont(11),
        textAlign: 'left',
    },
    cellPriceWide: {
        flex: 4,
        fontSize: scaleUpFont(11),
        textAlign: 'left',
    },
    cellVolume: {
        flex: 3,
        fontSize: scaleUpFont(11),
        textAlign: 'right',
    },
    cellVolumeNarrow: {
        flex: 2,
        fontSize: scaleUpFont(11),
        textAlign: 'right',
    },
})

export default RecentTrades
