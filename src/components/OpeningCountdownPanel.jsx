import React, { useLayoutEffect, useMemo, useRef } from 'react'
import { StyleSheet, View } from 'react-native'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useCountDown } from '@/hooks/useCountDown'
import AppText from '@/components/AppText'
import Blurred3DBadge from '@/components/Blurred3DImage'
import { formatOpeningCountdownParts } from '@/components/OpeningCountdown'
import {
    resolveOpenTime,
    useOpeningCountdownGate,
    useTradeOpeningCountdownGate,
} from '@/features/opening-countdown'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

/** @deprecated 使用 @/features/opening-countdown resolveOpenTime */
export function resolveOpeningCountdownOpenTime(openTime) {
    return resolveOpenTime(openTime)
}

/** @deprecated 使用 resolveOpeningCountdownOpenTime */
export const resolveChartOpenTime = resolveOpeningCountdownOpenTime

/**
 * @deprecated 请使用 useOpeningCountdownGate / shouldShowOpeningCountdown
 */
export function isOpeningCountdownActive(openTime) {
    const numeric = Number(openTime)
    return Number.isFinite(numeric) && numeric > Date.now()
}

/**
 * @deprecated 请使用 useOpeningCountdownGate
 */
export function useOpeningCountdownVisible(openTime) {
    const gate = useOpeningCountdownGate({ openTime, hasTradeData: false })
    return {
        visible: gate.showCountdown,
        targetTimestamp: gate.openTime,
        onComplete: () => {},
        setVisible: () => {},
        contentVisible: gate.contentVisible,
    }
}

function TimeUnit({ value, unitLabel }) {
    const isWide = value.length >= 3
    return (
        <View style={styles.unitColumn}>
            <View
                className="items-center justify-center bg-[--color-background-primary100]"
                style={[styles.unit, isWide && styles.unitWide]}
            >
                <AppText
                    style={styles.unitText}
                    className="text-center text-[--color-text]"
                    fontFamily="semibold"
                    useFontForAllLanguages
                >
                    {value}
                </AppText>
            </View>
            <AppText
                style={styles.unitLabel}
                className="text-center text-[--color-text-subtle]"
                fontFamily="medium"
                useFontForAllLanguages
            >
                {unitLabel}
            </AppText>
        </View>
    )
}

function Colon() {
    return (
        <AppText
            style={styles.colon}
            className="text-center text-[--color-text-weak]"
            fontFamily="bold"
            useFontForAllLanguages
        >
            :
        </AppText>
    )
}

function OpeningCountdownPanelContent({
    targetTimestamp,
    symbol,
    icons,
    product,
    style,
}) {
    const { t } = useTranslation()
    const { days, hours, minutes, seconds } = useCountDown(targetTimestamp || 0)

    const parts = useMemo(
        () => formatOpeningCountdownParts(days, hours, minutes, seconds),
        [days, hours, minutes, seconds],
    )

    const startTimeText = useMemo(() => {
        const numeric = Number(targetTimestamp)
        if (!Number.isFinite(numeric) || numeric <= 0) return '--'
        return dayjs(numeric).format('YYYY-MM-DD HH:mm:ss')
    }, [targetTimestamp])

    return (
        <View style={[styles.container, style]}>
            <View style={styles.headerBlock}>
                <Blurred3DBadge
                    src={icons}
                    symbol={symbol}
                    product={product}
                    containerSize={proportionalScale(48)}
                    size={proportionalScale(48)}
                    circular
                />
                <View style={styles.startTimeBlock}>
                    <AppText
                        style={styles.label}
                        className="text-center text-[--color-text-weak]"
                        fontFamily="regular"
                        useFontForAllLanguages
                    >
                        {t('chart_opening_start_time')}
                    </AppText>
                    <AppText
                        style={styles.startTimeValue}
                        className="text-center text-[--color-text]"
                        fontFamily="medium"
                        useFontForAllLanguages
                    >
                        {startTimeText}
                    </AppText>
                </View>
            </View>

            <View style={styles.countdownBlock}>
                <AppText
                    style={styles.label}
                    className="text-center text-[--color-text-subtle]"
                    fontFamily="regular"
                    useFontForAllLanguages
                >
                    {t('chart_opening_countdown')}
                </AppText>
                <View style={styles.timerRow}>
                    <TimeUnit value={parts.hours} unitLabel={t('chart_countdown_unit_h')} />
                    <Colon />
                    <TimeUnit value={parts.minutes} unitLabel={t('chart_countdown_unit_m')} />
                    <Colon />
                    <TimeUnit value={parts.seconds} unitLabel={t('chart_countdown_unit_s')} />
                </View>
            </View>
        </View>
    )
}

/**
 * 开盘倒计时公共面板（图标 + 开盘时间 + 大号 HH:MM:SS）
 *
 * 传入 mode 时走交易/详情门闸：HTTP 首屏 → 到期轮询 status；
 * 到期后仅该币对专用 WS ticker（_source）有推送或 openStatus=1 卸载。
 * 未传 mode 时保留旧 gate（兼容）。
 *
 * @param {object} props
 * @param {'spot'|'cryptoSpot'|'rwaContract'|'cryptoContract'} [props.mode]
 * @param {number|string} [props.openTime]
 * @param {number|string} [props.openStatus] HTTP：1 已开盘 / 2 未开盘
 * @param {number|string} [props.targetTimestamp] 同 openTime
 * @param {boolean} [props.hasTradeData] 兼容旧调用
 * @param {number|string} [props.lastPrice] / tickerPrice：兼容推送信号
 * @param {number|string} [props.tickerPrice]
 * @param {object} [props.ticker] 该币对 WS ticker/market（推荐，不校验有效价）
 * @param {object} [props.source] 详情 HTTP
 * @param {object} [props.liveSource] 旧路径兼容；传 mode 后不再用其开盘字段
 * @param {() => void} [props.onContentVisibleChange]
 * @param {string} [props.symbol]
 * @param {any} [props.icons]
 * @param {number} [props.product]
 * @param {import('react').ReactNode} [props.children]
 * @param {import('react-native').StyleProp<import('react-native').ViewStyle>} [props.style]
 */
export default function OpeningCountdownPanel({
    mode,
    openTime,
    openStatus,
    targetTimestamp,
    hasTradeData,
    lastPrice,
    tickerPrice,
    ticker,
    source,
    liveSource,
    onContentVisibleChange,
    symbol,
    icons,
    product,
    children,
    style,
}) {
    const resolvedTickerPrice =
        tickerPrice ??
        lastPrice ??
        ticker?.latestPrice ??
        ticker?.price ??
        ticker?.lastPrice ??
        ticker?.c ??
        liveSource?.latestPrice ??
        liveSource?.price ??
        liveSource?.lastPrice ??
        liveSource?.c

    const tradeGate = useTradeOpeningCountdownGate({
        mode,
        symbol: symbol ?? source?.symbol,
        source,
        openStatus,
        openTime: openTime ?? targetTimestamp,
        targetTimestamp,
        ticker,
        tickerPrice: resolvedTickerPrice,
        enabled: !!mode,
    })

    const legacyGate = useOpeningCountdownGate({
        openStatus,
        openTime: openTime ?? targetTimestamp,
        hasTradeData,
        lastPrice: resolvedTickerPrice,
        source,
        liveSource: mode ? undefined : liveSource,
    })

    const gate = mode ? tradeGate : legacyGate

    const contentVisibleRef = useRef(undefined)
    useLayoutEffect(() => {
        if (contentVisibleRef.current === gate.contentVisible) return
        contentVisibleRef.current = gate.contentVisible
        onContentVisibleChange?.(gate.contentVisible)
    }, [gate.contentVisible, onContentVisibleChange])

    if (gate.showCountdown) {
        return (
            <OpeningCountdownPanelContent
                targetTimestamp={gate.openTime}
                symbol={symbol}
                icons={icons}
                product={product}
                style={style}
            />
        )
    }

    if (children != null) return children
    return null
}

/** @deprecated 使用 OpeningCountdownPanel */
export const ChartOpeningCountdownPanel = OpeningCountdownPanel

const styles = StyleSheet.create({
    container: {
        flex: 1,
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: proportionalScale(20),
        gap: proportionalVerticalScale(30),
    },
    headerBlock: {
        width: '100%',
        alignItems: 'center',
        gap: proportionalVerticalScale(10),
    },
    startTimeBlock: {
        width: '100%',
        alignItems: 'center',
        gap: proportionalVerticalScale(6),
    },
    countdownBlock: {
        width: '100%',
        alignItems: 'center',
        gap: proportionalVerticalScale(10),
    },
    label: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
    },
    startTimeValue: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
    },
    timerRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'center',
        gap: proportionalScale(16),
    },
    unitColumn: {
        alignItems: 'center',
        gap: proportionalVerticalScale(8),
    },
    unit: {
        minWidth: proportionalScale(46),
        paddingHorizontal: proportionalScale(8),
        paddingTop: proportionalVerticalScale(6),
        paddingBottom: proportionalVerticalScale(2),
        borderRadius: proportionalScale(8),
        alignItems: 'center',
        justifyContent: 'center',
    },
    unitWide: {
        minWidth: proportionalScale(58),
        paddingHorizontal: proportionalScale(10),
    },
    unitText: {
        fontSize: proportionalFontScale(24),
        lineHeight: proportionalFontScale(32),
        textAlign: 'center',
        textAlignVertical: 'center',
        includeFontPadding: false,
        transform: [{ translateY: proportionalVerticalScale(1.5) }],
    },
    unitLabel: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
    },
    colon: {
        width: proportionalScale(10),
        height: proportionalVerticalScale(38),
        fontSize: proportionalFontScale(36),
        lineHeight: proportionalFontScale(38),
        textAlign: 'center',
        textAlignVertical: 'center',
        includeFontPadding: false,
        transform: [{ translateY: proportionalVerticalScale(1.5) }],
    },
})
