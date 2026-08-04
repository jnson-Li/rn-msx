import React, { useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { useCountDown } from '@/hooks/useCountDown'
import AppText from '@/components/AppText'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'

/**
 * 小时：最少两位（不足补 0）；≥100 不补前导 0，不限制位数
 * 分钟 / 秒：始终两位补 0
 */
export function formatOpeningCountdownHours(totalHours) {
    const hours = Math.max(0, Math.floor(totalHours))
    if (hours < 100) return String(hours).padStart(2, '0')
    return String(hours)
}

export function formatOpeningCountdownParts(days, hours, minutes, seconds) {
    const totalHours = Number(days || 0) * 24 + Number(hours || 0)
    return {
        hours: formatOpeningCountdownHours(totalHours),
        minutes: String(Math.floor(Number(minutes) || 0)).padStart(2, '0'),
        seconds: String(Math.floor(Number(seconds) || 0)).padStart(2, '0'),
    }
}

function TimeUnit({ value }) {
    const isWide = value.length >= 3
    return (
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

/**
 * 开盘倒计时公共组件（列表紧凑版）
 * 展示 HH:MM:SS；到期后保持 00:00:00，是否卸载由外层 gate 决定。
 *
 * @param {object} props
 * @param {number} props.targetTimestamp - 开盘时间戳（毫秒）
 * @param {import('react-native').StyleProp<import('react-native').ViewStyle>} [props.style]
 */
export default function OpeningCountdown({ targetTimestamp, style }) {
    const { days, hours, minutes, seconds } = useCountDown(targetTimestamp || 0)

    const parts = useMemo(
        () => formatOpeningCountdownParts(days, hours, minutes, seconds),
        [days, hours, minutes, seconds],
    )

    return (
        <View style={[styles.container, style]}>
            <TimeUnit value={parts.hours} />
            <Colon />
            <TimeUnit value={parts.minutes} />
            <Colon />
            <TimeUnit value={parts.seconds} />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: proportionalScale(4),
    },
    unit: {
        minWidth: proportionalScale(22),
        paddingHorizontal: proportionalScale(2),
        paddingTop: proportionalScale(3),
        paddingBottom: proportionalScale(1),
        borderRadius: proportionalScale(4),
        alignItems: 'center',
        justifyContent: 'center',
    },
    unitWide: {
        minWidth: proportionalScale(28),
        paddingHorizontal: proportionalScale(4),
    },
    unitText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(18),
        textAlign: 'center',
        textAlignVertical: 'center',
        includeFontPadding: false,
        transform: [{ translateY: proportionalScale(1) }],
    },
    colon: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(18),
        transform: [{ translateY: proportionalScale(1) }],
    },
})
