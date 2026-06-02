import { View, StyleSheet, Pressable, Platform } from 'react-native'
import AppText from '@/components/AppText'
import { memo, useState, useMemo, useEffect, useRef, useCallback } from 'react'
import Icon from '@/components/Icon'
import EyeIcon from '@/assets/icon/home/EyeIcon'
import { formatNumberWithCommasFixed2, truncateDecimals2 } from '@/utils/utils'
import { getStockhomeAssets } from '@/api/us-trade'
import { CartesianChart, Line, useChartPressState } from 'victory-native'
import { Circle } from '@shopify/react-native-skia'
import { useAnimatedReaction, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { useTranslation } from 'react-i18next'
import AlignAndroidText from '@/components/AlignAndroidText'
import { scale, verticalScale, proportionalScale, ps } from '@/utils/size-matters'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { proportStyles } from '@/styles/proportStyles'
import { setShowBalance } from '@/store/slices/userslices'
import DashedUnderlineText from '@/views/home/components/DashedUnderlineText'
import DailyProfitSheet from '@/views/home/components/DailyProfitSheet'
import { useIsFocused } from '@react-navigation/native'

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
        alignSelf: 'stretch',
        justifyContent: 'center',
    },
    balanceTextFill: {
        flex: 1,
    },
    earningsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: verticalScale(2),
        alignSelf: 'stretch',
        minWidth: 0,
    },
    earningsLabelPressable: {
        flexShrink: 0,
    },
    earningsValueWrap: {
        flexShrink: 1,
        minWidth: 0,
    },
    leftWrap: {
        flex: 1,
        minWidth: 0,
    },
    chartWrap: {
        width: ps(90),
        minHeight: verticalScale(60),
        alignSelf: 'center',
    },
    chartInner: {
        flex: 1,
    },
})

const CHART_CURVE_PADDING = {
    top: verticalScale(10),
    bottom: verticalScale(10),
    left: scale(6),
    right: scale(6),
}

const formatCurrencyValue = (value, fallback = '$0.00') => {
    if (value === undefined || value === null || value === '') return fallback

    const numericValue = Number(value)
    if (!Number.isFinite(numericValue)) return fallback

    const sign = numericValue < 0 ? '-' : ''

    return `${sign}$${formatNumberWithCommasFixed2(Math.abs(numericValue), '0.00', 2)}`
}

const truncateDecimalsForWorklet = (value, decimals) => {
    'worklet'

    if (value === null || value === undefined || value === '') return '0'
    if (Number(value) === 0) return '0'

    const numericValue = Number(value)
    if (!Number.isFinite(numericValue)) return '0'

    const factor = Math.pow(10, decimals)
    return (Math.trunc(numericValue * factor) / factor).toFixed(decimals)
}

function AssetBalanceCard({ onTodayEarningsPress = () => {}, snapshotData }) {
    const [displayValue, setDisplayValue] = useState('0.00')
    const [apiTotalAsset, setApiTotalAsset] = useState('0.00')
    const [todayEarnings, setTodayEarnings] = useState('0.00')
    const [todayEarningsPercent, setTodayEarningsPercent] = useState('0')
    const [chartData, setChartData] = useState([])
    const [visible, setVisible] = useState(false)
    const [currentAmount, setCurrentAmount] = useState({
        daily_change_percent: 0,
        daily_change_amount: 0,
        total_asset: 0,
    })
    const { theme, priceColorConfig } = useSelector((state) => state.user)
    const showBalance = useSelector((state) => state.user.showBalance)
    const dispatch = useDispatch()
    const isFocused = useIsFocused()
    const originalEarnings = useSharedValue({ amount: '0.00', percent: '0' })
    const balanceFromApiRef = useRef('0.00')
    const chartDataSignatureRef = useRef('')
    const earningsAmountRef = useRef('0.00')
    const earningsPercentRef = useRef('0')
    const isChartPressActiveRef = useRef(false)
    const prevIsActiveRef = useRef(false)
    const isChartActiveSV = useSharedValue(false)
    const timerRef = useRef(null)
    const isMountedRef = useRef(true)
    const { state, isActive } = useChartPressState({ x: 0, y: { amount: 0 } })
    const { t } = useTranslation()
    const dailyEarningsDetail = currentAmount?.dailyEarningsDetail || {}

    useEffect(() => {
        isChartPressActiveRef.current = isActive
        isChartActiveSV.value = isActive
    }, [isActive, isChartActiveSV])

    useAnimatedReaction(
        () => state.y.amount.value.value,
        (currentValue) => {
            if (!isChartActiveSV.value) return
            if (!Number.isFinite(currentValue)) return
            scheduleOnRN(setDisplayValue, truncateDecimalsForWorklet(currentValue, 2))
        },
    )

    const handleShowBalance = () => {
        dispatch(setShowBalance(!showBalance))
    }

    const getAssetDetail = useCallback(async () => {
        const res = await getStockhomeAssets({ days: 90 })

        if (res?.extra?.code === 0) {
            setCurrentAmount(res.data || {})
        }
    }, [])

    useEffect(() => {
        if (prevIsActiveRef.current && !isActive) {
            setDisplayValue((prev) =>
                prev === balanceFromApiRef.current ? prev : balanceFromApiRef.current,
            )
            setTodayEarnings((prev) =>
                prev === earningsAmountRef.current ? prev : earningsAmountRef.current,
            )
            setTodayEarningsPercent((prev) =>
                prev === earningsPercentRef.current ? prev : earningsPercentRef.current,
            )
        }
        prevIsActiveRef.current = isActive
    }, [isActive, originalEarnings])

    const applySnapshotData = useCallback(
        (data) => {
            if (!data) return

            const { asset_snapshots, daily_change_amount, daily_change_percent, total_asset } = data

            const formattedChartData = Array.isArray(asset_snapshots)
                ? asset_snapshots.map((item, index) => ({
                      day: index,
                      amount: parseFloat(item.amount),
                  }))
                : []
            // 轮询时如果曲线数据没变，就不要重复 setState，避免图表闪烁。
            const nextChartSignature = JSON.stringify(formattedChartData)
            if (chartDataSignatureRef.current !== nextChartSignature) {
                chartDataSignatureRef.current = nextChartSignature
                setChartData(formattedChartData)
            }

            const totalStr =
                total_asset != null && total_asset !== '' ? String(total_asset) : '0.00'
            balanceFromApiRef.current = totalStr

            const dailyChangeAmountNum = Number.parseFloat(daily_change_amount)
            const dailyChangePercentNum = Number.parseFloat(daily_change_percent)
            const amountStr = Number.isFinite(dailyChangeAmountNum)
                ? truncateDecimals2(daily_change_amount, 2)
                : '0.00'
            const percentStr = Number.isFinite(dailyChangePercentNum)
                ? `${dailyChangePercentNum}`
                : '0'

            originalEarnings.value = {
                amount: amountStr,
                percent: percentStr,
            }
            earningsAmountRef.current = amountStr
            earningsPercentRef.current = percentStr

            // 顶部卡片只消费父级传入的快照；同值不重复写入，减少不必要重渲染。
            setApiTotalAsset((prev) => (prev === totalStr ? prev : totalStr))
            if (!isChartPressActiveRef.current) {
                setDisplayValue((prev) => (prev === totalStr ? prev : totalStr))
                setTodayEarnings((prev) => (prev === amountStr ? prev : amountStr))
                setTodayEarningsPercent((prev) => (prev === percentStr ? prev : percentStr))
            }
        },
        [originalEarnings],
    )

    useEffect(() => {
        if (snapshotData) {
            applySnapshotData(snapshotData)
        }
    }, [snapshotData, applySnapshotData])

    useEffect(() => {
        isMountedRef.current = true

        return () => {
            isMountedRef.current = false
        }
    }, [])

    useEffect(() => {
        if (!isFocused) {
            if (timerRef.current) {
                clearInterval(timerRef.current)
                timerRef.current = null
            }
            return
        }

        getAssetDetail()

        timerRef.current = setInterval(() => {
            if (isMountedRef.current) {
                getAssetDetail()
            }
        }, 10000)

        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current)
                timerRef.current = null
            }
        }
    }, [getAssetDetail, isFocused])

    const displayConfig = useMemo(() => {
        const palette = jsTheme[theme]

        const amountValue = Number(String(todayEarnings).replace(/[$,%\s,]/g, ''))
        const percentValue = Number(String(todayEarningsPercent).replace(/[%\s,]/g, ''))
        const changeAmount = Number.isFinite(amountValue) ? amountValue : 0
        const changePercent = Number.isFinite(percentValue) ? percentValue : 0
        const isNegative = changeAmount < 0
        const isZero = !changeAmount

        const colorClass = isNegative
            ? 'text-[--color-text-down]'
            : isZero
              ? 'text-[--color-text-weak]'
              : 'text-[--color-text-up]'

        const isPercentNegative = changePercent < 0
        const isPercentZero = !changePercent
        const percentColorClass = isPercentNegative
            ? 'text-[--color-text-down]'
            : isPercentZero
              ? 'text-[--color-text-weak]'
              : 'text-[--color-text-up]'

        let chartLineColor
        if (isNegative) {
            chartLineColor = priceColorConfig?.downColor || palette.colorTextDown
        } else if (!isZero) {
            chartLineColor = priceColorConfig?.upColor || palette.colorTextUp
        } else {
            const firstAmount = chartData[0]?.amount
            const lastAmount = chartData[chartData.length - 1]?.amount
            if (firstAmount != null && lastAmount != null && lastAmount !== firstAmount) {
                chartLineColor =
                    lastAmount > firstAmount
                        ? priceColorConfig?.upColor || palette.colorTextUp
                        : priceColorConfig?.downColor || palette.colorTextDown
            } else {
                chartLineColor = palette.colorTextWeak
            }
        }

        const sign = isNegative ? '-' : isZero ? '' : '+'
        const formattedEarnings = `${sign}$${formatNumberWithCommasFixed2(Math.abs(changeAmount), '0.00', 2)}`
        const formattedPercent = `${formatNumberWithCommasFixed2(changePercent, '0.00', 2)}%`

        return {
            earnings: formattedEarnings,
            percent: formattedPercent,
            colorClass,
            percentColorClass,
            chartLineColor,
        }
    }, [todayEarnings, todayEarningsPercent, theme, chartData, priceColorConfig])

    const formatBalance = (value, maxLen = 13) => {
        const s = String(value ?? '')
        if (s.length <= maxLen) return s
        return s.slice(0, maxLen) + '...'
    }

    return (
        <View className="flex-row" style={styles.container}>
            <View className="flex-col" style={[styles.leftColumn, styles.leftWrap]}>
                <View className="flex-row items-center" style={styles.titleRow}>
                    <AlignAndroidText
                        className="text-[--color-text-weak] font-[400]"
                        style={proportStyles.fontSize13}
                    >
                        {t('stonks_stock_account_balance')}
                    </AlignAndroidText>
                    <Pressable onPress={handleShowBalance} hitSlop={10}>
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
                <View className="flex-row items-center" style={styles.balanceRow}>
                    <AppText
                        fontFamily="semibold"
                        className="text-[--color-text] font-[600]"
                        style={[proportStyles.fontSize30, styles.balanceTextFill]}
                        numberOfLines={1}
                        minimumFontScale={0.4}
                        useFontForAllLanguages
                    >
                        {showBalance ? (
                            <AppText fontFamily="medium" className="text-[--color-text]">
                                ******
                            </AppText>
                        ) : (
                            '$' + formatBalance(formatNumberWithCommasFixed2(displayValue, '0.00'))
                        )}
                    </AppText>
                </View>
                <View style={styles.earningsRow}>
                    <Pressable
                        onPress={() => {
                            onTodayEarningsPress()
                            setVisible(true)
                        }}
                        style={styles.earningsLabelPressable}
                    >
                        <DashedUnderlineText
                            // className="text-[--color-text]"
                            style={{
                                paddingBottom: Platform.OS === 'ios' ? 2 : 3,
                            }}
                        >
                            {t('stonks_assets_today_earnings')}
                        </DashedUnderlineText>
                    </Pressable>
                    <View style={styles.earningsValueWrap}>
                        <AppText
                            className={`${displayConfig.colorClass} font-[500] text-[14px]`}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.85}
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text-subtle]">
                                    ******
                                </AppText>
                            ) : (
                                <>
                                    <AppText
                                        className={`${displayConfig.colorClass} font-[500] text-[14px]`}
                                        useFontForAllLanguages
                                        fontFamily="medium"
                                    >
                                        {` ${displayConfig.earnings} `}
                                    </AppText>
                                    <AppText
                                        className={`${displayConfig.percentColorClass} font-[500] text-[14px]`}
                                        useFontForAllLanguages
                                        fontFamily="medium"
                                    >
                                        {`(${displayConfig.percent})`}
                                    </AppText>
                                </>
                            )}
                        </AppText>
                    </View>
                </View>
            </View>
            <View style={styles.chartWrap}>
                {!showBalance && Number(apiTotalAsset) > 0 && chartData.length > 0 && (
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
                            domainPadding={CHART_CURVE_PADDING}
                        >
                            {({ points }) => (
                                <>
                                    <Line
                                        points={points.amount}
                                        color={displayConfig.chartLineColor}
                                        strokeWidth={scale(1.5)}
                                        strokeCap="round"
                                        strokeJoin="round"
                                        curveType="natural"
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
            <DailyProfitSheet
                isOpen={visible}
                onClose={() => setVisible(false)}
                startAsset={formatCurrencyValue(dailyEarningsDetail.startAsset)}
                startTime={dailyEarningsDetail.startTime || '--'}
                endAsset={formatCurrencyValue(dailyEarningsDetail.endAsset)}
                endTime={dailyEarningsDetail.endTime || '--'}
                netInflowAsset={formatCurrencyValue(dailyEarningsDetail.netInflow)}
                depositAmount={formatCurrencyValue(dailyEarningsDetail.deposit)}
                withdrawAmount={formatCurrencyValue(dailyEarningsDetail.withdraw)}
                otherAmount={formatCurrencyValue(dailyEarningsDetail.other)}
                todayProfit={formatCurrencyValue(
                    dailyEarningsDetail.todayEarnings ?? currentAmount?.daily_change_amount,
                )}
            />
        </View>
    )
}

export default memo(AssetBalanceCard)
