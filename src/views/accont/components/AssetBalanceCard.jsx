import { Text, TouchableOpacity, View, StyleSheet, Pressable } from 'react-native'
import { memo, useState, useMemo, useEffect, use } from 'react'
import Icon from '@/components/Icon'
import EyeIcon from '@/assets/icon/home/EyeIcon'
import { truncateDecimalTrimZero } from '@/utils/utils'
import { CartesianChart, Line, useChartPressState } from 'victory-native'
import { Circle } from '@shopify/react-native-skia'
import { useAnimatedReaction, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { assetSnapshot } from '@/api/accont'
import { useIsFocused } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import AlignAndroidText from '@/components/AlignAndroidText'
import { scale, verticalScale, proportionalScale } from '@/utils/size-matters'
import DottedUnderlineText from '@/views/home/components/DottedUnderlineText'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'
import { proportStyles } from '@/styles/proportStyles'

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
        flex: 1,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
        gap: verticalScale(4),
        alignSelf: 'stretch',
        minWidth: 0,
    },
    earningsLabelPressable: {
        flexShrink: 0,
    },
    /** 与「今日收益」并排时占剩余宽度，Text 才会在左列内折行而不盖住图表 */
    earningsValueWrap: {
        flexGrow: 1,
        flexShrink: 1,
        flexBasis: 0,
        minWidth: 0,
    },
    leftWrap: {
        flex: 1,
        minWidth: 0,
    },
    chartWrap: {
        width: 130,
        alignSelf: 'stretch',
    },
    chartInner: {
        flex: 1,
    },
})

function AssetBalanceCard({ onTipsPress = () => {}, onTodayEarningsPress = () => {} }) {
    const [displayValue, setDisplayValue] = useState('0.00')
    const [todayEarnings, setTodayEarnings] = useState('$0.00')
    const [todayEarningsPercent, setTodayEarningsPercent] = useState('0.00%')
    const theme = useSelector((state) => state.user.theme)
    const showBalance = useSelector((state) => state.user.showBalance)
    const [chartData, setChartData] = useState([])
    const isFocused = useIsFocused()
    const originalEarnings = useSharedValue({ amount: 0, percent: 0 })
    const { state, isActive } = useChartPressState({ x: 0, y: { amount: 0 } })
    const { t } = useTranslation()

    useAnimatedReaction(
        () => state.y.amount.value.value,
        (currentValue) => {
            if (isActive) {
                scheduleOnRN(setTodayEarnings, '--')
                scheduleOnRN(setTodayEarningsPercent, '--')
                scheduleOnRN(setDisplayValue, currentValue.toFixed(2))
            } else {
                const amount = originalEarnings.value.amount
                const percent = originalEarnings.value.percent
                scheduleOnRN(setTodayEarnings, amount)
                scheduleOnRN(setTodayEarningsPercent, percent)
                scheduleOnRN(setDisplayValue, displayValue)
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
        const palette = jsTheme[theme]

        if (todayEarnings === '--') {
            return {
                earnings: '--',
                percent: '--',
                colorClass: 'text-[--color-text-weak]',
                chartLineColor: palette.colorTextWeak,
            }
        }

        const changeAmount = parseFloat(todayEarnings)
        const isNegative = changeAmount < 0
        const isZero = changeAmount === 0

        const colorClass = isNegative
            ? 'text-[--color-text-down]'
            : isZero
              ? 'text-[--color-text-weak]'
              : 'text-[--color-text-up]'

        const chartLineColor = isNegative
            ? palette.colorTextDown
            : isZero
              ? palette.colorTextWeak
              : palette.colorTextUp

        const sign = isNegative ? '' : isZero ? '' : '+'
        const formattedEarnings = `${sign}${truncateDecimalTrimZero(changeAmount)}`
        const formattedPercent = `${sign}${truncateDecimalTrimZero(todayEarningsPercent)}%`

        return {
            earnings: formattedEarnings,
            percent: formattedPercent,
            colorClass,
            chartLineColor,
        }
    }, [todayEarnings, todayEarningsPercent, theme])

    const formatBalance = (value, maxLen = 11) => {
        if (value.length <= maxLen) return value
        return value.slice(0, maxLen) + '...'
    }

    return (
        <View className="flex-row" style={styles.container}>
            <View className="flex-col justify-between" style={[styles.leftColumn, styles.leftWrap]}>
                <View className="flex-row items-center" style={styles.titleRow}>
                    <AlignAndroidText
                        className="text-[--color-text-weak] font-[400]"
                        style={proportStyles.fontSize13}
                    >
                        {t('stonks_stock_account_balance')}
                    </AlignAndroidText>
                    <Pressable onPress={onTipsPress} hitSlop={10}>
                        {showBalance ? (
                            <Icon
                                size={proportionalScale(16)}
                                className="text-[--color-icon-subtle]"
                                icon="&#xe6b6;"
                            />
                        ) : (
                            <EyeIcon size={proportionalScale(16)} />
                        )}
                    </Pressable>
                </View>
                <View className="flex-row items-center flex-1" style={styles.balanceRow}>
                    <Text
                        className="text-[--color-text] font-[700] leading-normal"
                        style={[styles.balanceText, proportStyles.fontSize32]}
                        numberOfLines={1}
                        adjustsFontSizeToFit={true}
                        minimumFontScale={0.4}
                    >
                        {showBalance ? (
                            <Text className="text-[--color-text]">*****</Text>
                        ) : (
                            '$' + formatBalance(displayValue)
                        )}
                    </Text>
                </View>
                <View style={styles.earningsRow}>
                    <Pressable onPress={onTodayEarningsPress} style={styles.earningsLabelPressable}>
                        <DottedUnderlineText
                            dotColor={jsTheme[theme].colorText}
                            style={{ marginTop: 0 }}
                        >
                            {t('stonks_assets_today_earnings')}
                        </DottedUnderlineText>
                    </Pressable>
                    <View style={styles.earningsValueWrap}>
                        <AlignAndroidText
                            className={`${displayConfig.colorClass} font-[400] text-[14px]`}
                        >
                            {showBalance ? (
                                <Text className="text-[--color-text-subtle]">**********</Text>
                            ) : (
                                `${displayConfig.earnings} (${displayConfig.percent})`
                            )}
                        </AlignAndroidText>
                    </View>
                </View>
            </View>
            {Number(displayValue) > 0 &&
                (showBalance ? null : (
                    <View style={styles.chartWrap}>
                        {chartData.length > 0 && (
                            <View style={styles.chartInner}>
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
                                                color={displayConfig.chartLineColor}
                                                strokeWidth={scale(1.5)}
                                                animate={{ type: 'timing', duration: 300 }}
                                            />
                                            {isActive && (
                                                <Circle
                                                    cx={state.x.position}
                                                    cy={state.y.amount.position}
                                                    r={scale(3)}
                                                    color={displayConfig.chartLineColor}
                                                    opacity={0.8}
                                                />
                                            )}
                                        </>
                                    )}
                                </CartesianChart>
                            </View>
                        )}
                    </View>
                ))}
        </View>
    )
}

export default memo(AssetBalanceCard)
