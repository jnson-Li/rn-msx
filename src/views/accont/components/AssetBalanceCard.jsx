import { Text, TouchableOpacity, View, StyleSheet } from 'react-native'
import { memo, useState, useMemo, useEffect } from 'react'
import { Tips } from '@/assets/icon'
import { CartesianChart, Line, useChartPressState } from 'victory-native'
import { Circle } from '@shopify/react-native-skia'
import { useAnimatedReaction, runOnJS, useSharedValue } from 'react-native-reanimated'
import { assetSnapshot } from '@/api/accont'
import { useIsFocused } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import AlignAndroidText from '@/components/AlignAndroidText'
import { scale, verticalScale, moderateScale } from '@/utils/size-matters'

const styles = StyleSheet.create({
    dotted: {
        height: StyleSheet.hairlineWidth,
        marginTop: verticalScale(2),
        borderBottomWidth: 1,
        borderBottomColor: '#383838',
        borderStyle: 'dashed',
    },
    container: {
        marginTop: verticalScale(24),
        gap: scale(4),
    },
    leftColumn: {
        gap: verticalScale(8),
    },
    titleRow: {
        gap: scale(4),
    },
    balanceRow: {
        height: verticalScale(32),
    },
    balanceText: {
        fontSize: scale(30),
        lineHeight: scale(30),
    },
    earningsRow: {
        gap: verticalScale(4),
    },
})

function AssetBalanceCard({ onTipsPress = () => {}, onTodayEarningsPress = () => {} }) {
    const [displayValue, setDisplayValue] = useState('0.00')
    const [todayEarnings, setTodayEarnings] = useState('$0.00')
    const [todayEarningsPercent, setTodayEarningsPercent] = useState('0.00%')
    const [chartData, setChartData] = useState([])
    const isFocused = useIsFocused()
    const originalEarnings = useSharedValue({ amount: 0, percent: 0 })
    const { state, isActive } = useChartPressState({ x: 0, y: { amount: 0 } })
    const { t } = useTranslation()

    useAnimatedReaction(
        () => state.y.amount.value.value,
        (currentValue) => {
            if (isActive) {
                runOnJS(setTodayEarnings)('--')
                runOnJS(setTodayEarningsPercent)('--')
                runOnJS(setDisplayValue)(currentValue.toFixed(2))
            } else {
                const amount = originalEarnings.value.amount
                const percent = originalEarnings.value.percent
                runOnJS(setTodayEarnings)(amount)
                runOnJS(setTodayEarningsPercent)(percent)
                runOnJS(setDisplayValue)(displayValue)
            }
        },
        [isActive],
    )

    const fetchSnapshot = async () => {
        try {
            const res = await assetSnapshot()

            if (res.data) {
                const { asset_snapshots, daily_change_amount, daily_change_percent, total_asset } =
                    res.data

                if (!Array.isArray(asset_snapshots) || asset_snapshots.length === 0) {
                    return
                }

                const formattedChartData = asset_snapshots.map((item, index) => ({
                    day: index,
                    amount: parseFloat(item.amount),
                }))

                setChartData(formattedChartData)
                setDisplayValue(total_asset)
                setTodayEarnings(parseFloat(daily_change_amount).toFixed(2))
                setTodayEarningsPercent(daily_change_percent)

                originalEarnings.value = {
                    amount: parseFloat(daily_change_amount).toFixed(2),
                    percent: daily_change_percent,
                }
            }
        } catch (err) {
            console.error('获取资产快照失败:', err)
        }
    }

    useEffect(() => {
        if (!isFocused) return
        const timer = setInterval(() => {
            fetchSnapshot()
        }, 4000)
        fetchSnapshot()
        return () => clearInterval(timer)
    }, [isFocused])

    const displayConfig = useMemo(() => {
        if (todayEarnings === '--') {
            return {
                earnings: '--',
                percent: '--',
                colorClass: 'text-[--color-text]',
            }
        }

        const changeAmount = parseFloat(todayEarnings)
        const isNegative = changeAmount < 0
        const isZero = changeAmount === 0

        const colorClass = isNegative
            ? 'text-[--color-text-down]'
            : isZero
              ? 'text-[--color-text]'
              : 'text-[--color-text-up]'

        const sign = isNegative ? '' : isZero ? '' : '+'
        const formattedEarnings = `${sign}${changeAmount.toFixed(2)}`
        const formattedPercent = `${sign}${todayEarningsPercent}%`

        return {
            earnings: formattedEarnings,
            percent: formattedPercent,
            colorClass,
        }
    }, [todayEarnings, todayEarningsPercent])

    const formatBalance = (value, maxLen = 11) => {
        if (value.length <= maxLen) return value
        return value.slice(0, maxLen) + '...'
    }

    return (
        <View className="flex-row" style={styles.container}>
            <View className="flex-col justify-between flex-1" style={styles.leftColumn}>
                <View className="flex-row items-center" style={styles.titleRow}>
                    <AlignAndroidText className="text-[--color-text-weak] font-[400] text-[14px]">
                        {t('stonks_stock_account_balance')}
                    </AlignAndroidText>
                    <TouchableOpacity onPress={onTipsPress} hitSlop={10}>
                        <Tips size={scale(14)} />
                    </TouchableOpacity>
                </View>
                <View className="flex-row items-center flex-1" style={styles.balanceRow}>
                    <Text
                        className="text-[--color-text] font-[700] text-[32px]"
                        style={styles.balanceText}
                        numberOfLines={1}
                        adjustsFontSizeToFit={true}
                        minimumFontScale={0.4}
                    >
                        ${formatBalance(displayValue)}
                    </Text>
                </View>
                <View className="flex-col items-start flex-1" style={styles.earningsRow}>
                    <TouchableOpacity onPress={onTodayEarningsPress}>
                        <Text className="text-[--color-text] font-[400] text-[14px]">
                            {t('stonks_assets_today_earnings')}
                        </Text>
                        <View style={styles.dotted} />
                    </TouchableOpacity>
                    <View>
                        <Text className={`${displayConfig.colorClass} font-[400] text-[14px] `}>
                            {displayConfig.earnings} ({displayConfig.percent})
                        </Text>
                    </View>
                </View>
            </View>
            {Number(displayValue) > 0 && (
                <View className="flex-1">
                    {chartData.length > 0 && (
                        <CartesianChart
                            data={chartData}
                            xKey="day"
                            yKeys={['amount']}
                            axisOptions={{
                                lineColor: 'transparent',
                                tickCount: 0,
                            }}
                            chartPressState={state}
                            frame={{
                                lineWidth: 0,
                                strokeColor: 'transparent',
                            }}
                            domainPadding={5}
                        >
                            {({ points }) => (
                                <>
                                    <Line
                                        points={points.amount}
                                        color="#EB4B6D"
                                        strokeWidth={scale(2)}
                                        animate={{ type: 'timing', duration: 300 }}
                                    />
                                    {isActive && (
                                        <Circle
                                            cx={state.x.position}
                                            cy={state.y.amount.position}
                                            r={scale(3)}
                                            color="#EB4B6D"
                                            opacity={0.8}
                                        />
                                    )}
                                </>
                            )}
                        </CartesianChart>
                    )}
                </View>
            )}
        </View>
    )
}

export default memo(AssetBalanceCard)
